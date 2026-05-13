import { notFound } from "next/navigation";
import Link from "next/link";

type Turn = {
  id: string;
  role: string;
  content: string;
  toolName?: string;
  ts: string;
};

type Event = {
  id: string;
  type: string;
  payload: Record<string, unknown>;
  ts: string;
};

type Conversation = {
  id: string;
  vertical: string | null;
  channel: string;
  direction: string;
  agentName: string | null;
  startedAt: string;
  endedAt: string | null;
  durationSec: number | null;
  dispositionCode: string | null;
  customer: { name: string; customerId: string; vertical: string; phone: string; email: string } | null;
  turns: Turn[];
  events: Event[];
  nps: { score: number; comment?: string } | null;
};

const ROLE_STYLE: Record<string, string> = {
  USER: "bg-blue-900/40 border-blue-800 text-blue-100",
  ASSISTANT: "bg-gray-800 border-gray-700 text-white",
  TOOL: "bg-yellow-900/30 border-yellow-800 text-yellow-100 font-mono text-xs",
};

const EVENT_TYPE_COLOR: Record<string, string> = {
  AUTH_PASSED: "text-green-400",
  AUTH_FAILED: "text-red-400",
  AGENT_HANDOFF: "text-blue-400",
  TOOL_CALLED: "text-gray-500",
  ESCALATED: "text-yellow-400",
  CALL_ENDED: "text-gray-400",
  INTENT_DETECTED: "text-purple-400",
};

async function getConversation(id: string): Promise<Conversation | null> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const res = await fetch(`${baseUrl}/api/admin/transcripts/${id}`, { cache: "no-store" });
  if (!res.ok) return null;
  return res.json();
}

export default async function TranscriptDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const conv = await getConversation(id);
  if (!conv) notFound();

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <header className="border-b border-gray-800 px-6 py-4 flex items-center gap-4">
        <Link href="/admin/transcripts" className="text-gray-500 hover:text-white text-sm">
          ← Transcripciones
        </Link>
        <h1 className="text-lg font-semibold">Conversación</h1>
        <span className="text-xs text-gray-600 ml-2">{conv.id}</span>
      </header>

      <main className="p-6 max-w-5xl mx-auto space-y-6">
        {/* Meta */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            ["Cliente", conv.customer ? `${conv.customer.name} (${conv.customer.customerId})` : "Anónimo"],
            ["Canal", conv.channel],
            ["Vertical", conv.vertical ?? "—"],
            ["Dirección", conv.direction],
            ["Inicio", new Date(conv.startedAt).toLocaleString("es-MX")],
            ["Duración", conv.durationSec != null ? `${conv.durationSec}s` : "—"],
            ["Disposición", conv.dispositionCode ?? "En curso"],
            ["NPS", conv.nps ? `${conv.nps.score}/10` : "—"],
          ].map(([label, value]) => (
            <div key={label} className="bg-gray-900 border border-gray-800 rounded-lg p-3">
              <p className="text-xs text-gray-500 mb-0.5">{label}</p>
              <p className="text-sm font-medium text-white">{value}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Transcript */}
          <div className="lg:col-span-2 space-y-3">
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Transcripción</h2>
            {conv.turns.length === 0 ? (
              <p className="text-gray-600 text-sm">Sin turnos registrados</p>
            ) : (
              conv.turns.map((t) => (
                <div key={t.id} className={`border rounded-lg px-4 py-3 ${ROLE_STYLE[t.role] ?? "bg-gray-800"}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-semibold opacity-60">{t.role}</span>
                    {t.toolName && <span className="text-xs opacity-40">· {t.toolName}</span>}
                    <span className="text-xs opacity-30 ml-auto">
                      {new Date(t.ts).toLocaleTimeString("es-MX")}
                    </span>
                  </div>
                  <p className="whitespace-pre-wrap">{t.content}</p>
                </div>
              ))
            )}
          </div>

          {/* Event timeline */}
          <div>
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">
              Timeline de eventos
            </h2>
            {conv.events.length === 0 ? (
              <p className="text-gray-600 text-sm">Sin eventos</p>
            ) : (
              <div className="space-y-2">
                {conv.events.map((e) => (
                  <div key={e.id} className="flex gap-3 items-start">
                    <div className="w-1.5 h-1.5 rounded-full bg-gray-700 mt-1.5 shrink-0" />
                    <div>
                      <span className={`text-xs font-semibold ${EVENT_TYPE_COLOR[e.type] ?? "text-gray-400"}`}>
                        {e.type}
                      </span>
                      <p className="text-xs text-gray-600 mt-0.5">
                        {new Date(e.ts).toLocaleTimeString("es-MX")}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {conv.nps && (
              <div className="mt-6 bg-gray-900 border border-gray-800 rounded-xl p-4">
                <p className="text-xs text-gray-500 mb-1">NPS</p>
                <p className="text-3xl font-bold text-white">{conv.nps.score}<span className="text-gray-600 text-lg">/10</span></p>
                {conv.nps.comment && (
                  <p className="text-xs text-gray-400 mt-2 italic">"{conv.nps.comment}"</p>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
