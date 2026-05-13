"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import type OpenAI from "openai";

// ─── Types ────────────────────────────────────────────────────────────────────
type Customer = { id: string; customerId: string; name: string; vertical: "SEGUROS" | "BANCA" | "TELCO" };
type ChatMessage = OpenAI.Chat.ChatCompletionMessageParam;

// ─── Vertical theming (all classes listed literally for Tailwind to include) ──
const VERTICAL_THEME = {
  SEGUROS: { avatarBg: "bg-emerald-600", shadow: "shadow-emerald-500/30", pingBg: "bg-emerald-500/20", dotBg: "bg-emerald-500", badgeText: "text-emerald-300", badgeBg: "bg-emerald-900/30 border-emerald-700/40" },
  BANCA:   { avatarBg: "bg-blue-600",    shadow: "shadow-blue-500/30",    pingBg: "bg-blue-500/20",    dotBg: "bg-blue-500",    badgeText: "text-blue-300",    badgeBg: "bg-blue-900/30 border-blue-700/40" },
  TELCO:   { avatarBg: "bg-purple-600",  shadow: "shadow-purple-500/30",  pingBg: "bg-purple-500/20",  dotBg: "bg-purple-500",  badgeText: "text-purple-300",  badgeBg: "bg-purple-900/30 border-purple-700/40" },
};
const DEFAULT_THEME = { avatarBg: "bg-indigo-600", shadow: "shadow-indigo-500/30", pingBg: "bg-indigo-500/20", dotBg: "bg-indigo-500", badgeText: "text-indigo-300", badgeBg: "bg-indigo-900/30 border-indigo-700/40" };

const VERTICAL_LABEL: Record<string, string> = { SEGUROS: "Seguros", BANCA: "Banca", TELCO: "Telco" };

// ─── SVG Icons ────────────────────────────────────────────────────────────────
const PhoneIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z" />
  </svg>
);

const PhoneOffIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <line x1="1" y1="1" x2="23" y2="23" />
    <path d="M16.72 11.06A10.94 10.94 0 0119 12.55M5 5a10.94 10.94 0 00-1.91 6.63m18.46 1.11c-1.62-.62-3.36-.98-5.18-1.03M4.29 7.31a10.85 10.85 0 00-.96 1.98M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-2.36-2.07M1.92 13.86a10.94 10.94 0 001.44 4.24 2 2 0 001.76 1.54h3a2 2 0 002-1.72 12.84 12.84 0 00.7-2.81 2 2 0 00-.45-2.11l-.27-.27" />
  </svg>
);

const MicIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z" />
    <path d="M19 10v2a7 7 0 01-14 0v-2" />
    <line x1="12" y1="19" x2="12" y2="23" /><line x1="8" y1="23" x2="16" y2="23" />
  </svg>
);

const MicOffIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <line x1="1" y1="1" x2="23" y2="23" />
    <path d="M9 9v3a3 3 0 005.12 2.12M15 9.34V4a3 3 0 00-5.94-.6" />
    <path d="M17 16.95A7 7 0 015 12v-2m14 0v2a7 7 0 01-.11 1.23" />
    <line x1="12" y1="19" x2="12" y2="23" /><line x1="8" y1="23" x2="16" y2="23" />
  </svg>
);

const MessageIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
  </svg>
);

const SendIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
  </svg>
);

const BotIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="11" width="18" height="10" rx="2" />
    <path d="M12 2a2 2 0 012 2v3h-4V4a2 2 0 012-2z" />
    <circle cx="8.5" cy="16.5" r="1.5" fill="currentColor" stroke="none" />
    <circle cx="15.5" cy="16.5" r="1.5" fill="currentColor" stroke="none" />
    <line x1="12" y1="7" x2="12" y2="11" />
  </svg>
);

const ChevronRightIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="9 18 15 12 9 6" />
  </svg>
);

// ─── Waveform bar heights (fixed to avoid render flicker) ────────────────────
const WAVE_HEIGHTS = [10, 20, 28, 16, 22];

// ─── Agent display names ─────────────────────────────────────────────────────
const AGENT_DISPLAY: Record<string, string> = {
  router: "IVR — Bienvenida",
  status_agent: "Consultas",
  appointment_agent: "Citas",
  data_update_agent: "Actualización de datos",
  outbound_agent: "Outbound",
};

// ─── Component ───────────────────────────────────────────────────────────────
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

  const theme = selectedCustomer ? (VERTICAL_THEME[selectedCustomer.vertical] ?? DEFAULT_THEME) : DEFAULT_THEME;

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

  // ─── Text mode ──────────────────────────────────────────────────────────────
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

  // ─── Voice mode ─────────────────────────────────────────────────────────────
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

      const { client_secret, model: realtimeModel, conversationId: convId } = await fetch("/api/realtime/session", {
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

      // Proxy SDP through our server so no browser extension headers reach OpenAI.
      const sdpRes = await fetch("/api/realtime/sdp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sdp: offer.sdp, clientSecret: client_secret.value }),
      });

      if (!sdpRes.ok) {
        const err = await sdpRes.json().catch(() => ({ error: sdpRes.statusText }));
        throw new Error(`OpenAI Realtime: ${JSON.stringify(err.error)}`);
      }
      const answerSdp = await sdpRes.text();
      await pc.setRemoteDescription({ type: "answer", sdp: answerSdp });
      setCallState("active");
    } catch (err) {
      console.error("Voice call error:", err);
      setCallState("idle");
      const msg = err instanceof Error ? err.message : String(err);
      alert(`Error al iniciar la llamada de voz:\n${msg}`);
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

  // ─── Derived avatar background ───────────────────────────────────────────────
  const avatarBg =
    callState === "active" ? theme.avatarBg
    : callState === "connecting" ? "bg-slate-700"
    : callState === "ended" ? "bg-emerald-700"
    : "bg-slate-700";

  const showTranscript = callState === "active" || transcript.length > 0;

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col">
      {/* Header */}
      <header className="border-b border-slate-700/50 bg-slate-900/80 backdrop-blur-sm px-5 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-lg bg-indigo-600 flex items-center justify-center shrink-0">
            <BotIcon className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="text-sm font-semibold text-slate-200">AI Contact Center</span>
          {selectedCustomer && (
            <span className={`ml-1 px-2 py-0.5 rounded text-xs font-medium border ${theme.badgeBg} ${theme.badgeText}`}>
              {VERTICAL_LABEL[selectedCustomer.vertical]}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          {/* Customer selector */}
          <select
            className="bg-slate-800 border border-slate-700/60 rounded-lg px-3 py-1.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 disabled:opacity-50"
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

          {/* Mode toggle */}
          <div className="flex rounded-lg border border-slate-700/60 overflow-hidden text-sm">
            {(["text", "voice"] as const).map((m) => (
              <button
                key={m}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 transition-colors ${
                  mode === m ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200"
                }`}
                onClick={() => setMode(m)}
                disabled={callState === "active" || callState === "connecting"}
              >
                {m === "voice" ? <MicIcon className="w-3.5 h-3.5" /> : <MessageIcon className="w-3.5 h-3.5" />}
                {m === "voice" ? "Voz" : "Texto"}
              </button>
            ))}
          </div>

          <a
            href="/admin/dashboard"
            className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-300 transition-colors"
          >
            Admin <ChevronRightIcon className="w-3 h-3" />
          </a>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Center panel */}
        <div className="flex flex-col items-center justify-center flex-1 gap-7 p-8">
          {/* Avatar with pulse rings */}
          <div className="relative flex items-center justify-center" style={{ width: "7rem", height: "7rem" }}>
            {callState === "active" && mode === "voice" && (
              <>
                <div className={`absolute w-28 h-28 rounded-full ${theme.pingBg} animate-ping`} />
                <div className={`absolute w-28 h-28 rounded-full ${theme.pingBg} animate-ping`} style={{ animationDelay: "300ms" }} />
                <div className={`absolute w-28 h-28 rounded-full ${theme.pingBg} animate-ping`} style={{ animationDelay: "600ms" }} />
              </>
            )}
            {callState === "connecting" && (
              <div className="absolute w-28 h-28 rounded-full bg-slate-500/20 animate-ping" />
            )}
            <div
              className={`relative z-10 w-28 h-28 rounded-full flex items-center justify-center transition-all duration-500 ${avatarBg} ${
                callState === "active" ? `shadow-[0_0_40px] ${theme.shadow}` : ""
              }`}
            >
              <BotIcon className="w-12 h-12 text-white/90" />
            </div>
            {callState === "active" && selectedCustomer && (
              <div className={`absolute -top-1 -right-1 z-20 w-4 h-4 rounded-full border-2 border-slate-950 ${theme.dotBg}`} />
            )}
          </div>

          {/* Agent name + state */}
          <div className="text-center space-y-1">
            <p className="text-xl font-semibold text-white">
              {callState === "active" || callState === "ended"
                ? AGENT_DISPLAY[agentName] ?? agentName
                : callState === "connecting" ? "Conectando..."
                : "Asistente IA"}
            </p>
            {callState === "active" && (
              <p className="text-slate-400 text-sm tabular-nums">{formatDuration(duration)}</p>
            )}
            {callState === "ended" && (
              <p className="text-emerald-400 text-sm">Llamada finalizada</p>
            )}
            {selectedCustomer && callState === "idle" && (
              <p className="text-slate-500 text-sm">{selectedCustomer.name} · {VERTICAL_LABEL[selectedCustomer.vertical]}</p>
            )}
          </div>

          {/* Waveform bars — voice active, not muted */}
          {callState === "active" && mode === "voice" && !isMuted && (
            <div className="flex items-end gap-1.5">
              {WAVE_HEIGHTS.map((h, i) => (
                <div
                  key={i}
                  className="w-1.5 rounded-full bg-indigo-400"
                  style={{
                    height: h,
                    transformOrigin: "bottom",
                    animation: "waveBar 1.2s ease-in-out infinite",
                    animationDelay: `${i * 130}ms`,
                  }}
                />
              ))}
            </div>
          )}

          {/* Call start button (idle) */}
          {callState === "idle" && (
            <button
              onClick={startCall}
              disabled={!selectedCustomer}
              className="w-16 h-16 rounded-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center shadow-lg hover:shadow-emerald-500/30 transition-all active:scale-95"
            >
              <PhoneIcon className="w-7 h-7 text-white" />
            </button>
          )}

          {/* Active call controls */}
          {callState === "active" && (
            <div className="flex gap-4">
              {mode === "voice" && (
                <button
                  onClick={toggleMute}
                  className={`w-12 h-12 rounded-full flex items-center justify-center transition-all active:scale-95 ${
                    isMuted
                      ? "bg-amber-600 hover:bg-amber-500 shadow-amber-500/30 shadow-md"
                      : "bg-slate-700 hover:bg-slate-600"
                  }`}
                >
                  {isMuted ? <MicOffIcon className="w-5 h-5 text-white" /> : <MicIcon className="w-5 h-5 text-white" />}
                </button>
              )}
              <button
                onClick={endCall}
                className="w-12 h-12 rounded-full bg-red-600 hover:bg-red-500 flex items-center justify-center shadow-lg hover:shadow-red-500/30 transition-all active:scale-95"
              >
                <PhoneOffIcon className="w-5 h-5 text-white" />
              </button>
            </div>
          )}

          {/* Text input */}
          {callState === "active" && mode === "text" && (
            <form onSubmit={handleTextSubmit} className="w-full max-w-lg flex gap-2">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Escribe tu mensaje..."
                className="flex-1 bg-slate-800 border border-slate-700/60 rounded-xl px-4 py-2.5 text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                disabled={isThinking}
                autoFocus
              />
              <button
                type="submit"
                disabled={!inputText.trim() || isThinking}
                className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 rounded-xl px-4 py-2.5 transition-colors flex items-center gap-1.5 text-sm font-medium"
              >
                {isThinking ? (
                  <span className="flex gap-0.5 items-center">
                    <span className="w-1 h-1 rounded-full bg-white/70 animate-bounce" style={{ animationDelay: "0ms" }} />
                    <span className="w-1 h-1 rounded-full bg-white/70 animate-bounce" style={{ animationDelay: "150ms" }} />
                    <span className="w-1 h-1 rounded-full bg-white/70 animate-bounce" style={{ animationDelay: "300ms" }} />
                  </span>
                ) : (
                  <><SendIcon className="w-4 h-4" /> Enviar</>
                )}
              </button>
            </form>
          )}

          {/* Idle hint */}
          {callState === "idle" && !selectedCustomer && (
            <p className="text-slate-600 text-sm">Selecciona un cliente demo para comenzar</p>
          )}
        </div>

        {/* Transcript panel */}
        {showTranscript && (
          <div className="w-80 border-l border-slate-700/50 flex flex-col bg-slate-900/40">
            <div className="px-4 py-3 border-b border-slate-700/50 flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Transcripción</p>
              {callState === "active" && (
                <span className={`text-xs font-medium ${theme.badgeText}`}>
                  {AGENT_DISPLAY[agentName] ?? agentName}
                </span>
              )}
            </div>
            <div ref={transcriptRef} className="flex-1 overflow-y-auto p-4 space-y-3">
              {transcript.map((t, i) => (
                t.role === "system" ? (
                  <div key={i} className="flex justify-center">
                    <span className="text-xs text-amber-500/70 italic px-3 py-1 bg-amber-900/20 rounded-full border border-amber-700/30">
                      {t.text}
                    </span>
                  </div>
                ) : (
                  <div key={i} className={`flex ${t.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`max-w-[84%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                        t.role === "user"
                          ? "bg-indigo-600 text-white rounded-br-sm"
                          : "bg-slate-700/80 text-slate-100 rounded-bl-sm"
                      }`}
                    >
                      {t.text}
                    </div>
                  </div>
                )
              ))}
              {isThinking && (
                <div className="flex justify-start">
                  <div className="bg-slate-700/80 rounded-2xl rounded-bl-sm px-4 py-3 flex gap-1 items-center">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: "0ms" }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: "150ms" }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: "300ms" }} />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
