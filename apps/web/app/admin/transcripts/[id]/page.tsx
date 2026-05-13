import { notFound } from "next/navigation";
import Link from "next/link";

type Turn = { id: string; role: string; content: string; toolName?: string; ts: string };
type Event = { id: string; type: string; payload: Record<string, unknown>; ts: string };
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
  USER: "bg-indigo-900/30 border border-indigo-700/40 text-indigo-100",
  ASSISTANT: "bg-slate-800 border border-slate-700/50 text-slate-100",
  TOOL: "bg-amber-900/20 border border-amber-700/40 text-amber-200 font-mono text-xs",
};

const EVENT_COLOR: Record<string, string> = {
  AUTH_PASSED: "text-emerald-400",
  AUTH_FAILED: "text-red-400",
  AGENT_HANDOFF: "text-blue-400",
  TOOL_CALLED: "text-slate-500",
  ESCALATED: "text-amber-400",
  CALL_ENDED: "text-slate-400",
  INTENT_DETECTED: "text-purple-400",
};

const EVENT_DOT: Record<string, string> = {
  AUTH_PASSED: "bg-emerald-500",
  AUTH_FAILED: "bg-red-500",
  AGENT_HANDOFF: "bg-blue-500",
  ESCALATED: "bg-amber-500",
  INTENT_DETECTED: "bg-purple-500",
};

const ArrowLeftIcon = () => (
  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" />
  </svg>
);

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

  const metaFields = [
    ["Cliente", conv.customer ? `${conv.customer.name} (${conv.customer.customerId})` : "Anónimo"],
    ["Canal", conv.channel],
    ["Vertical", conv.vertical ?? "—"],
    ["Dirección", conv.direction],
    ["Inicio", new Date(conv.startedAt).toLocaleString("es-MX")],
    ["Duración", conv.durationSec != null ? `${conv.durationSec}s` : "—"],
    ["Disposición", conv.dispositionCode ?? "En curso"],
    ["NPS", conv.nps ? `${conv.nps.score}/10` : "—"],
  ];

  return (
    <div className="p-6 space-y-6 max-w-5xl">
      {/* Page header */}
      <div className="flex items-center gap-3">
        <Link
          href="/admin/transcripts"
          className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-300 transition-colors"
        >
          <ArrowLeftIcon />
          Transcripciones
        </Link>
        <span className="text-slate-700">/</span>
        <h1 className="text-lg font-semibold text-white">Conversación</h1>
        <span className="text-xs text-slate-600 font-mono">{conv.id.slice(0, 8)}…</span>
      </div>

      {/* Meta grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {metaFields.map(([label, value]) => (
          <div key={label} className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-3">
            <p className="text-xs text-slate-500 mb-0.5">{label}</p>
            <p className="text-sm font-medium text-white truncate">{value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Transcript */}
        <div className="lg:col-span-2 space-y-2.5">
          <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Transcripción</h2>
          {conv.turns.length === 0 ? (
            <p className="text-slate-600 text-sm py-8 text-center">Sin turnos registrados</p>
          ) : (
            conv.turns.map((t) => (
              <div key={t.id} className={`rounded-xl px-4 py-3 ${ROLE_STYLE[t.role] ?? "bg-slate-800 border border-slate-700/50"}`}>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-xs font-semibold opacity-60 uppercase tracking-wide">{t.role}</span>
                  {t.toolName && <span className="text-xs opacity-40">· {t.toolName}</span>}
                  <span className="text-xs opacity-30 ml-auto tabular-nums">
                    {new Date(t.ts).toLocaleTimeString("es-MX")}
                  </span>
                </div>
                <p className="whitespace-pre-wrap text-sm leading-relaxed">{t.content}</p>
              </div>
            ))
          )}
        </div>

        {/* Sidebar: events + NPS */}
        <div className="space-y-6">
          <div>
            <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Timeline</h2>
            {conv.events.length === 0 ? (
              <p className="text-slate-600 text-sm">Sin eventos</p>
            ) : (
              <div className="space-y-3">
                {conv.events.map((e) => (
                  <div key={e.id} className="flex gap-3 items-start">
                    <div className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${EVENT_DOT[e.type] ?? "bg-slate-600"}`} />
                    <div>
                      <span className={`text-xs font-semibold ${EVENT_COLOR[e.type] ?? "text-slate-400"}`}>
                        {e.type}
                      </span>
                      <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                        {new Date(e.ts).toLocaleTimeString("es-MX")}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {conv.nps && (
            <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
              <p className="text-xs text-slate-500 uppercase tracking-wider mb-2">NPS Score</p>
              <p className="text-4xl font-bold text-white tabular-nums">
                {conv.nps.score}
                <span className="text-slate-600 text-xl">/10</span>
              </p>
              {conv.nps.comment && (
                <p className="text-xs text-slate-400 mt-3 italic border-t border-slate-700/50 pt-3">
                  &ldquo;{conv.nps.comment}&rdquo;
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
