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
  VOICE: "bg-blue-900 text-blue-300",
  TEXT: "bg-purple-900 text-purple-300",
};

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

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <header className="border-b border-gray-800 px-6 py-4 flex items-center gap-4">
        <a href="/admin/dashboard" className="text-gray-500 hover:text-white text-sm">← Dashboard</a>
        <h1 className="text-lg font-semibold">Transcripciones</h1>
        <span className="text-gray-500 text-sm ml-auto">{total} conversaciones</span>
      </header>

      <main className="p-6">
        {/* Filters */}
        <div className="flex gap-3 mb-6">
          <select
            className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white"
            value={vertical}
            onChange={(e) => { setVertical(e.target.value); setPage(1); }}
          >
            <option value="">Todos los verticales</option>
            <option value="SEGUROS">Seguros</option>
            <option value="BANCA">Banca</option>
            <option value="TELCO">Telco</option>
          </select>
          <select
            className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white"
            value={channel}
            onChange={(e) => { setChannel(e.target.value); setPage(1); }}
          >
            <option value="">Todos los canales</option>
            <option value="VOICE">Voz</option>
            <option value="TEXT">Texto</option>
          </select>
        </div>

        {loading ? (
          <div className="text-center text-gray-500 py-20">Cargando...</div>
        ) : rows.length === 0 ? (
          <div className="text-center text-gray-500 py-20">Sin conversaciones registradas</div>
        ) : (
          <>
            <div className="rounded-xl border border-gray-800 overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-900 text-gray-500 text-xs uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3 text-left">Cliente</th>
                    <th className="px-4 py-3 text-left">Canal</th>
                    <th className="px-4 py-3 text-left">Vertical</th>
                    <th className="px-4 py-3 text-left">Agente</th>
                    <th className="px-4 py-3 text-left">Inicio</th>
                    <th className="px-4 py-3 text-left">Duración</th>
                    <th className="px-4 py-3 text-left">Disposición</th>
                    <th className="px-4 py-3 text-left">NPS</th>
                    <th className="px-4 py-3 text-left">Turnos</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {rows.map((r) => (
                    <tr key={r.id} className="hover:bg-gray-900/50 transition-colors">
                      <td className="px-4 py-3 text-white font-medium">
                        {r.customer ? `${r.customer.name} (${r.customer.customerId})` : "Anónimo"}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${CHANNEL_BADGE[r.channel] ?? "bg-gray-800 text-gray-400"}`}>
                          {r.channel}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-400">{r.vertical ?? "—"}</td>
                      <td className="px-4 py-3 text-gray-400 truncate max-w-[140px]">{r.agentName ?? "—"}</td>
                      <td className="px-4 py-3 text-gray-400">
                        {new Date(r.startedAt).toLocaleString("es-MX", { dateStyle: "short", timeStyle: "short" })}
                      </td>
                      <td className="px-4 py-3 text-gray-400">
                        {r.durationSec != null ? `${r.durationSec}s` : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-medium ${r.dispositionCode === "RESUELTO" ? "text-green-400" : r.dispositionCode === "ESCALADO" ? "text-yellow-400" : "text-gray-500"}`}>
                          {r.dispositionCode ?? "En curso"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-400">{r.nps?.score ?? "—"}</td>
                      <td className="px-4 py-3 text-gray-500">{r._count.turns}</td>
                      <td className="px-4 py-3">
                        <Link href={`/admin/transcripts/${r.id}`} className="text-blue-400 hover:text-blue-300 text-xs">
                          Ver →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center gap-2 mt-4">
                <button
                  onClick={() => setPage((p) => p - 1)}
                  disabled={page === 1}
                  className="px-3 py-1 rounded bg-gray-800 text-sm disabled:opacity-40"
                >
                  Anterior
                </button>
                <span className="text-gray-500 text-sm py-1">{page} / {totalPages}</span>
                <button
                  onClick={() => setPage((p) => p + 1)}
                  disabled={page === totalPages}
                  className="px-3 py-1 rounded bg-gray-800 text-sm disabled:opacity-40"
                >
                  Siguiente
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
