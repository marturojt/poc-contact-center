"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import type OpenAI from "openai";

type Customer = { id: string; customerId: string; name: string; vertical: "SEGUROS" | "BANCA" | "TELCO" };
type ChatMessage = OpenAI.Chat.ChatCompletionMessageParam;

const VERTICAL_COLOR: Record<string, string> = {
  SEGUROS: "bg-emerald-600",
  BANCA: "bg-blue-600",
  TELCO: "bg-purple-600",
};
const VERTICAL_LABEL: Record<string, string> = {
  SEGUROS: "Seguros",
  BANCA: "Banca",
  TELCO: "Telco",
};

export default function CallPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [mode, setMode] = useState<"voice" | "text">("text");
  const [callState, setCallState] = useState<"idle" | "connecting" | "active" | "ended">("idle");
  const [agentName, setAgentName] = useState("router");
  const [transcript, setTranscript] = useState<{ role: string; text: string }[]>([]);
  const [inputText, setInputText] = useState("");
  const [isMuted, setIsMuted] = useState(false);
  const [duration, setDuration] = useState(0);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [isThinking, setIsThinking] = useState(false);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const dcRef = useRef<RTCDataChannel | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const durationRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const transcriptRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    fetch("/api/admin/customers").then((r) => r.json()).then(setCustomers).catch(console.error);
  }, []);

  // SSE listener for outbound ring events
  useEffect(() => {
    if (!selectedCustomer) return;
    const es = new EventSource(`/api/outbound/ring?customerId=${selectedCustomer.id}`);
    es.onmessage = (e) => {
      if (!e.data || e.data === ": heartbeat") return;
      try {
        const data = JSON.parse(e.data);
        if (data.event === "incoming_call") {
          sessionStorage.setItem("pendingCall", JSON.stringify(data));
          window.location.href = "/ringing";
        }
      } catch {}
    };
    return () => es.close();
  }, [selectedCustomer]);

  useEffect(() => {
    if (transcriptRef.current) transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight;
  }, [transcript]);

  useEffect(() => {
    if (callState === "active") {
      durationRef.current = setInterval(() => setDuration((d) => d + 1), 1000);
    } else {
      if (durationRef.current) clearInterval(durationRef.current);
      if (callState === "idle") setDuration(0);
    }
    return () => { if (durationRef.current) clearInterval(durationRef.current); };
  }, [callState]);

  const formatDuration = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  // ─── Text mode ────────────────────────────────────────────────────────────

  const sendTextMessage = useCallback(
    async (text: string, currentAgent: string, prevMessages: ChatMessage[], convId: string | null) => {
      if (!text.trim()) return;
      setTranscript((t) => [...t, { role: "user", text }]);
      setIsThinking(true);
      setInputText("");

      let assistantText = "";
      let newConvId = convId;
      let newAgent = currentAgent;
      let newMessages: ChatMessage[] = prevMessages;

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: text, agentName: currentAgent, conversationId: convId, messages: prevMessages }),
        });

        const reader = res.body!.getReader();
        const decoder = new TextDecoder();

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const lines = decoder.decode(value).split("\n");
          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            try {
              const data = JSON.parse(line.slice(6));
              if (data.type === "token") {
                assistantText += data.token;
                setTranscript((t) => {
                  const last = t[t.length - 1];
                  if (last?.role === "assistant") return [...t.slice(0, -1), { role: "assistant", text: assistantText }];
                  return [...t, { role: "assistant", text: data.token }];
                });
              } else if (data.type === "done") {
                newConvId = data.conversationId;
                newAgent = data.agentName;
                newMessages = data.messages;
                setConversationId(newConvId);
                setAgentName(newAgent);
                setChatMessages(newMessages);
              }
            } catch {}
          }
        }
      } catch {
        setTranscript((t) => [...t, { role: "system", text: "Error de conexión. Intenta de nuevo." }]);
      } finally {
        setIsThinking(false);
      }

      return { convId: newConvId, agent: newAgent, messages: newMessages };
    },
    []
  );

  const startTextCall = useCallback(async () => {
    setCallState("connecting");
    setTranscript([]);
    setChatMessages([]);
    setConversationId(null);
    setAgentName("router");
    setCallState("active");
    await sendTextMessage("Hola", "router", [], null);
  }, [sendTextMessage]);

  // ─── Voice mode ───────────────────────────────────────────────────────────

  const endCall = useCallback(() => {
    pcRef.current?.close();
    pcRef.current = null;
    dcRef.current = null;
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;
    if (audioRef.current) audioRef.current.srcObject = null;
    setCallState("ended");
    setTimeout(() => setCallState("idle"), 3000);
  }, []);

  const handleRealtimeEvent = useCallback(
    async (event: Record<string, unknown>, convId: string) => {
      const type = event.type as string;

      if (type === "conversation.item.created") {
        const item = event.item as Record<string, unknown>;
        const role = item.role as string;
        const content = item.content as Array<{ type: string; text?: string; transcript?: string }>;
        const text =
          content?.find((c) => c.type === "input_text" || c.type === "text")?.text ??
          content?.find((c) => c.type === "input_audio")?.transcript ?? "";
        if (text && (role === "user" || role === "assistant")) {
          setTranscript((t) => [...t, { role, text }]);
        }
      }

      if (type === "response.audio_transcript.delta") {
        const delta = event.delta as string;
        setTranscript((t) => {
          const last = t[t.length - 1];
          if (last?.role === "assistant") return [...t.slice(0, -1), { role: "assistant", text: last.text + delta }];
          return [...t, { role: "assistant", text: delta }];
        });
      }

      if (type === "response.function_call_arguments.done") {
        const toolName = event.name as string;
        const callId = event.call_id as string;
        const args = JSON.parse(event.arguments as string);

        const result = await fetch(`/api/tools/${toolName}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ args, conversationId: convId }),
        }).then((r) => r.json());

        if (toolName === "transfer_to_agent" && result.transferredTo) setAgentName(result.transferredTo);
        if (toolName === "end_call") endCall();

        dcRef.current?.send(JSON.stringify({
          type: "conversation.item.create",
          item: { type: "function_call_output", call_id: callId, output: JSON.stringify(result) },
        }));
        dcRef.current?.send(JSON.stringify({ type: "response.create" }));
      }
    },
    [endCall]
  );

  const startVoiceCall = useCallback(async () => {
    setCallState("connecting");
    setTranscript([]);
    setAgentName("router");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      localStreamRef.current = stream;

      const { client_secret, conversationId: convId } = await fetch("/api/realtime/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentName: "router", customerId: selectedCustomer?.id }),
      }).then((r) => r.json());

      setConversationId(convId);

      const pc = new RTCPeerConnection();
      pcRef.current = pc;

      pc.ontrack = (e) => {
        if (!audioRef.current) { audioRef.current = new Audio(); audioRef.current.autoplay = true; }
        audioRef.current.srcObject = e.streams[0];
      };

      stream.getTracks().forEach((t) => pc.addTrack(t, stream));

      const dc = pc.createDataChannel("oai-events");
      dcRef.current = dc;
      dc.onmessage = async (e) => {
        const event = JSON.parse(e.data);
        await handleRealtimeEvent(event, convId);
      };

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      const sdpRes = await fetch(
        `https://api.openai.com/v1/realtime?model=${process.env.NEXT_PUBLIC_REALTIME_MODEL ?? "gpt-4o-realtime-preview-2024-12-17"}`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${client_secret.value}`, "Content-Type": "application/sdp" },
          body: offer.sdp,
        }
      );

      await pc.setRemoteDescription({ type: "answer", sdp: await sdpRes.text() });
      setCallState("active");
    } catch (err) {
      console.error("Voice call error:", err);
      setCallState("idle");
      alert("No se pudo iniciar la llamada de voz. Verifica los permisos del micrófono.");
    }
  }, [selectedCustomer, handleRealtimeEvent]);

  const startCall = useCallback(() => {
    if (mode === "voice") startVoiceCall();
    else startTextCall();
  }, [mode, startVoiceCall, startTextCall]);

  const toggleMute = useCallback(() => {
    localStreamRef.current?.getAudioTracks().forEach((t) => { t.enabled = isMuted; });
    setIsMuted((m) => !m);
  }, [isMuted]);

  const handleTextSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!inputText.trim() || callState !== "active") return;
      sendTextMessage(inputText, agentName, chatMessages, conversationId);
    },
    [inputText, callState, agentName, chatMessages, conversationId, sendTextMessage]
  );

  const agentDisplay: Record<string, string> = {
    router: "IVR — Bienvenida y Auth",
    status_agent: "Agente de Consultas",
    appointment_agent: "Agente de Citas",
    data_update_agent: "Agente de Actualización",
    outbound_agent: "Agente Outbound",
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col">
      <header className="border-b border-gray-800 px-6 py-3 flex items-center justify-between">
        <h1 className="text-sm font-semibold tracking-wider text-gray-400 uppercase">Contact Center Demo</h1>
        <div className="flex items-center gap-3">
          <select
            className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={selectedCustomer?.id ?? ""}
            onChange={(e) => setSelectedCustomer(customers.find((c) => c.id === e.target.value) ?? null)}
            disabled={callState === "active" || callState === "connecting"}
          >
            <option value="">Selecciona un cliente demo</option>
            {(["SEGUROS", "BANCA", "TELCO"] as const).map((v) => (
              <optgroup key={v} label={VERTICAL_LABEL[v]}>
                {customers.filter((c) => c.vertical === v).map((c) => (
                  <option key={c.id} value={c.id}>{c.name} ({c.customerId})</option>
                ))}
              </optgroup>
            ))}
          </select>

          <div className="flex rounded-lg border border-gray-700 overflow-hidden text-sm">
            {(["text", "voice"] as const).map((m) => (
              <button
                key={m}
                className={`px-4 py-1.5 transition-colors ${mode === m ? "bg-blue-600 text-white" : "bg-gray-800 text-gray-400 hover:bg-gray-700"}`}
                onClick={() => setMode(m)}
                disabled={callState === "active" || callState === "connecting"}
              >
                {m === "voice" ? "🎙 Voz" : "💬 Texto"}
              </button>
            ))}
          </div>

          <a href="/admin/dashboard" className="text-xs text-gray-500 hover:text-gray-300 transition-colors">Admin →</a>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <div className="flex flex-col items-center justify-center flex-1 gap-8 p-8">
          <div className="relative">
            <div
              className={`w-28 h-28 rounded-full flex items-center justify-center text-4xl font-bold transition-all ${
                callState === "active" ? "bg-blue-600 shadow-[0_0_40px_rgba(37,99,235,0.5)] animate-pulse"
                  : callState === "connecting" ? "bg-gray-700 animate-pulse"
                  : callState === "ended" ? "bg-green-800"
                  : "bg-gray-800"
              }`}
            >🤖</div>
            {callState === "active" && selectedCustomer && (
              <div className={`absolute -top-1 -right-1 w-5 h-5 rounded-full border-2 border-gray-950 ${VERTICAL_COLOR[selectedCustomer.vertical]}`} />
            )}
          </div>

          <div className="text-center">
            <p className="text-xl font-semibold">
              {callState === "active" || callState === "ended"
                ? agentDisplay[agentName] ?? agentName
                : callState === "connecting" ? "Conectando..." : "Asistente IA"}
            </p>
            {callState === "active" && <p className="text-gray-400 text-sm mt-1 tabular-nums">{formatDuration(duration)}</p>}
            {callState === "ended" && <p className="text-green-400 text-sm mt-1">Llamada finalizada</p>}
            {selectedCustomer && callState === "idle" && (
              <p className="text-gray-500 text-sm mt-1">{selectedCustomer.name} · {VERTICAL_LABEL[selectedCustomer.vertical]}</p>
            )}
          </div>

          {callState === "idle" && (
            <button
              onClick={startCall}
              disabled={!selectedCustomer}
              className="w-16 h-16 rounded-full bg-green-600 hover:bg-green-500 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center text-2xl shadow-lg transition-all"
            >📞</button>
          )}

          {callState === "active" && (
            <div className="flex gap-4">
              {mode === "voice" && (
                <button
                  onClick={toggleMute}
                  className={`w-12 h-12 rounded-full flex items-center justify-center text-xl transition-all ${isMuted ? "bg-yellow-600 hover:bg-yellow-500" : "bg-gray-700 hover:bg-gray-600"}`}
                >
                  {isMuted ? "🔇" : "🎙"}
                </button>
              )}
              <button onClick={endCall} className="w-12 h-12 rounded-full bg-red-600 hover:bg-red-500 flex items-center justify-center text-xl shadow-lg transition-all">📵</button>
            </div>
          )}

          {callState === "active" && mode === "text" && (
            <form onSubmit={handleTextSubmit} className="w-full max-w-lg flex gap-2">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Escribe tu mensaje..."
                className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={isThinking}
                autoFocus
              />
              <button type="submit" disabled={!inputText.trim() || isThinking} className="bg-blue-600 hover:bg-blue-500 disabled:opacity-40 rounded-lg px-4 py-2 text-sm font-medium transition-colors">
                {isThinking ? "..." : "Enviar"}
              </button>
            </form>
          )}
        </div>

        {(callState === "active" || transcript.length > 0) && (
          <div className="w-80 border-l border-gray-800 flex flex-col">
            <div className="px-4 py-3 border-b border-gray-800">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Transcripción</p>
            </div>
            <div ref={transcriptRef} className="flex-1 overflow-y-auto p-4 space-y-3">
              {transcript.map((t, i) => (
                <div key={i} className={`text-sm ${t.role === "user" ? "text-blue-300" : t.role === "assistant" ? "text-white" : "text-yellow-400 italic"}`}>
                  <span className="text-xs text-gray-600 mr-1">{t.role === "user" ? "Cliente:" : t.role === "assistant" ? "Agente:" : "Sistema:"}</span>
                  {t.text}
                </div>
              ))}
              {isThinking && <div className="text-gray-500 text-sm italic">Agente pensando...</div>}
            </div>
          </div>
        )}
      </div>

      {callState === "idle" && !selectedCustomer && (
        <div className="text-center text-gray-600 text-sm pb-6">Selecciona un cliente demo para comenzar</div>
      )}
    </div>
  );
}
