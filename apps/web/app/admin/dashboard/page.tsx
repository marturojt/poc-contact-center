"use client";

import { useState, useEffect } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from "recharts";

type KpiData = {
  totalConversations: number;
  byChannel: Record<string, number>;
  byVertical: Record<string, number>;
  byDisposition: Record<string, number>;
  avgDurationSec: number;
  authPassed: number;
  handoffs: number;
  escalations: number;
  nps: { avg: number | null; count: number };
  appointments: Record<string, number>;
};

const COLORS = ["#3b82f6", "#10b981", "#a855f7", "#f59e0b", "#ef4444"];

const StatCard = ({ label, value, sub }: { label: string; value: string | number; sub?: string }) => (
  <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
    <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">{label}</p>
    <p className="text-3xl font-bold text-white">{value}</p>
    {sub && <p className="text-xs text-gray-500 mt-1">{sub}</p>}
  </div>
);

export default function DashboardPage() {
  const [days, setDays] = useState(7);
  const [kpis, setKpis] = useState<KpiData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/admin/kpis?days=${days}`)
      .then((r) => r.json())
      .then((d) => { setKpis(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, [days]);

  const formatDuration = (s: number) => {
    if (s < 60) return `${s}s`;
    return `${Math.floor(s / 60)}m ${s % 60}s`;
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* Header */}
      <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <a href="/" className="text-gray-500 hover:text-white text-sm">← Demo</a>
          <h1 className="text-lg font-semibold">Dashboard</h1>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500">Período:</span>
          {[1, 7, 30].map((d) => (
            <button
              key={d}
              onClick={() => setDays(d)}
              className={`px-3 py-1 rounded-lg text-sm transition-colors ${
                days === d ? "bg-blue-600 text-white" : "bg-gray-800 text-gray-400 hover:bg-gray-700"
              }`}
            >
              {d === 1 ? "Hoy" : `${d}d`}
            </button>
          ))}
          <a
            href="/admin/transcripts"
            className="ml-4 text-sm text-gray-400 hover:text-white"
          >
            Transcripts →
          </a>
          <a
            href="/admin/outbound"
            className="text-sm text-gray-400 hover:text-white"
          >
            Outbound →
          </a>
          <a
            href={`/api/admin/export?type=conversations&days=${days}`}
            className="text-sm text-blue-400 hover:text-blue-300 ml-2"
          >
            ↓ CSV
          </a>
        </div>
      </header>

      <main className="p-6">
        {loading ? (
          <div className="flex items-center justify-center h-64 text-gray-500">Cargando...</div>
        ) : kpis ? (
          <div className="space-y-6">
            {/* KPI cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              <StatCard label="Conversaciones" value={kpis.totalConversations} />
              <StatCard label="Auth exitosa" value={kpis.authPassed} />
              <StatCard label="Handoffs" value={kpis.handoffs} />
              <StatCard label="Escalados" value={kpis.escalations} />
              <StatCard label="Duración prom." value={formatDuration(kpis.avgDurationSec)} />
              <StatCard
                label="NPS prom."
                value={kpis.nps.avg !== null ? kpis.nps.avg : "N/A"}
                sub={`${kpis.nps.count} respuestas`}
              />
            </div>

            {/* Charts row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* By vertical */}
              <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
                <p className="text-sm font-semibold text-gray-400 mb-4">Por vertical</p>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={Object.entries(kpis.byVertical).map(([name, value]) => ({ name, value }))}
                      cx="50%"
                      cy="50%"
                      outerRadius={70}
                      dataKey="value"
                      label={({ name, value }) => `${name}: ${value}`}
                    >
                      {Object.keys(kpis.byVertical).map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* By channel */}
              <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
                <p className="text-sm font-semibold text-gray-400 mb-4">Por canal</p>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={Object.entries(kpis.byChannel).map(([name, value]) => ({ name, value }))}>
                    <XAxis dataKey="name" stroke="#6b7280" />
                    <YAxis stroke="#6b7280" allowDecimals={false} />
                    <Tooltip contentStyle={{ backgroundColor: "#1f2937", border: "none" }} />
                    <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* By disposition */}
              <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
                <p className="text-sm font-semibold text-gray-400 mb-4">Por disposición</p>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart
                    data={Object.entries(kpis.byDisposition).map(([name, value]) => ({ name, value }))}
                    layout="vertical"
                  >
                    <XAxis type="number" stroke="#6b7280" allowDecimals={false} />
                    <YAxis type="category" dataKey="name" stroke="#6b7280" width={80} />
                    <Tooltip contentStyle={{ backgroundColor: "#1f2937", border: "none" }} />
                    <Bar dataKey="value" fill="#10b981" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Appointments */}
            {Object.keys(kpis.appointments).length > 0 && (
              <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
                <p className="text-sm font-semibold text-gray-400 mb-4">Citas por estado</p>
                <div className="flex flex-wrap gap-4">
                  {Object.entries(kpis.appointments).map(([status, count]) => (
                    <div key={status} className="flex flex-col items-center">
                      <span className="text-2xl font-bold text-white">{count}</span>
                      <span className="text-xs text-gray-500 mt-1">{status}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <p className="text-gray-500 text-center mt-20">No hay datos disponibles</p>
        )}
      </main>
    </div>
  );
}
