"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

type ConvRow = {
  id: string;
  vertical: string | null;
  channel: string;
  direction: string;
  agentName: string | null;
  startedAt: string;
  durationSec: number | null;
  dispositionCode: string | null;
  customer: { name: string; customerId: string } | null;
  nps: { score: number } | null;
  _count: { turns: number; events: number };
};

const CHANNEL_BADGE: Record<string, string> = {
  VOICE: "bg-indigo-900/40 text-indigo-300 border border-indigo-700/50",
  TEXT: "bg-purple-900/40 text-purple-300 border border-purple-700/50",
};

const VERTICAL_BADGE: Record<string, string> = {
  SEGUROS: "bg-emerald-900/30 text-emerald-300",
  BANCA: "bg-blue-900/30 text-blue-300",
  TELCO: "bg-purple-900/30 text-purple-300",
};

const DISPOSITION_COLOR: Record<string, string> = {
  RESUELTO: "text-emerald-400",
  ESCALADO: "text-amber-400",
};

const ChevronRightIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="9 18 15 12 9 6" />
  </svg>
);

export default function TranscriptsPage() {
  const [rows, setRows] = useState<ConvRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [vertical, setVertical] = useState("");
  const [channel, setChannel] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page) });
    if (vertical) params.set("vertical", vertical);
    if (channel) params.set("channel", channel);
    fetch(`/api/admin/transcripts?${params}`)
      .then((r) => r.json())
      .then((d) => { setRows(d.conversations); setTotal(d.total); setLoading(false); });
  }, [page, vertical, channel]);

  const totalPages = Math.ceil(total / 20);

  const selectClass = "bg-slate-800 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50";

  return (
    <div className="p-6 space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-white">Transcripciones</h1>
          <p className="text-xs text-slate-500 mt-0.5">{total} conversaciones registradas</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-3">
        <select className={selectClass} value={vertical} onChange={(e) => { setVertical(e.target.value); setPage(1); }}>
          <option value="">Todos los verticales</option>
          <option value="SEGUROS">Seguros</option>
          <option value="BANCA">Banca</option>
          <option value="TELCO">Telco</option>
        </select>
        <select className={selectClass} value={channel} onChange={(e) => { setChannel(e.target.value); setPage(1); }}>
          <option value="">Todos los canales</option>
          <option value="VOICE">Voz</option>
          <option value="TEXT">Texto</option>
        </select>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-12 bg-slate-800/50 rounded-lg animate-pulse" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <p className="text-slate-400 font-medium">Sin conversaciones registradas</p>
          <p className="text-slate-600 text-sm mt-1">Inicia una llamada en la pantalla Demo para ver resultados aquí</p>
        </div>
      ) : (
        <>
          <div className="rounded-xl border border-slate-700/50 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-800/80">
                <tr>
                  {["Cliente", "Canal", "Vertical", "Agente", "Inicio", "Dur.", "Disposición", "NPS", "Turnos", ""].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/50">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3 text-slate-200 font-medium">
                      {r.customer ? r.customer.name : "Anónimo"}
                      {r.customer && (
                        <span className="text-slate-500 text-xs ml-1.5 font-normal">
                          {r.customer.customerId}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${CHANNEL_BADGE[r.channel] ?? "bg-slate-800 text-slate-400"}`}>
                        {r.channel}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {r.vertical ? (
                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${VERTICAL_BADGE[r.vertical] ?? "text-slate-400"}`}>
                          {r.vertical}
                        </span>
                      ) : (
                        <span className="text-slate-600">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-400 truncate max-w-[120px]">{r.agentName ?? "—"}</td>
                    <td className="px-4 py-3 text-slate-400 tabular-nums">
                      {new Date(r.startedAt).toLocaleString("es-MX", { dateStyle: "short", timeStyle: "short" })}
                    </td>
                    <td className="px-4 py-3 text-slate-400 tabular-nums">
                      {r.durationSec != null ? `${r.durationSec}s` : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-medium ${DISPOSITION_COLOR[r.dispositionCode ?? ""] ?? "text-slate-500"}`}>
                        {r.dispositionCode ?? "En curso"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-400 tabular-nums">{r.nps?.score ?? "—"}</td>
                    <td className="px-4 py-3 text-slate-500 tabular-nums">{r._count.turns}</td>
                    <td className="px-4 py-3">
                      <Link href={`/admin/transcripts/${r.id}`} className="flex items-center gap-0.5 text-indigo-400 hover:text-indigo-300 text-xs transition-colors">
                        Ver <ChevronRightIcon className="w-3 h-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-3">
              <button
                onClick={() => setPage((p) => p - 1)}
                disabled={page === 1}
                className="px-3 py-1.5 rounded-lg bg-slate-800 text-sm text-slate-300 disabled:opacity-40 hover:bg-slate-700 transition-colors"
              >
                Anterior
              </button>
              <span className="text-slate-500 text-sm tabular-nums">{page} / {totalPages}</span>
              <button
                onClick={() => setPage((p) => p + 1)}
                disabled={page === totalPages}
                className="px-3 py-1.5 rounded-lg bg-slate-800 text-sm text-slate-300 disabled:opacity-40 hover:bg-slate-700 transition-colors"
              >
                Siguiente
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
