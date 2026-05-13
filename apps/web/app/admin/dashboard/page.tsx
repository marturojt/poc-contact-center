"use client";

import { useState, useEffect } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell,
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

const VERTICAL_COLORS: Record<string, string> = {
  SEGUROS: "#10b981",
  BANCA: "#3b82f6",
  TELCO: "#a855f7",
};
const CHART_COLORS = ["#10b981", "#3b82f6", "#a855f7", "#f59e0b", "#ef4444"];

const TOOLTIP_STYLE = {
  backgroundColor: "#1e293b",
  border: "1px solid #334155",
  borderRadius: "0.5rem",
  fontSize: "12px",
  color: "#f8fafc",
};

const DownloadIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
    <polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" />
  </svg>
);

const StatCard = ({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: string | number;
  sub?: string;
  accent?: string;
}) => (
  <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4 hover:bg-slate-800/80 transition-colors">
    <p className="text-xs text-slate-500 uppercase tracking-wider font-medium truncate">{label}</p>
    <p className={`text-2xl font-bold mt-1.5 tabular-nums ${accent ?? "text-white"}`}>{value}</p>
    {sub && <p className="text-xs text-slate-500 mt-1">{sub}</p>}
  </div>
);

const SectionTitle = ({ children }: { children: React.ReactNode }) => (
  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">{children}</p>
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
    <div className="p-6 space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-white">Dashboard</h1>
          <p className="text-xs text-slate-500 mt-0.5">Métricas de conversaciones</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">Período:</span>
          {[1, 7, 30].map((d) => (
            <button
              key={d}
              onClick={() => setDays(d)}
              className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                days === d
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200"
              }`}
            >
              {d === 1 ? "Hoy" : `${d}d`}
            </button>
          ))}
          <a
            href={`/api/admin/export?type=conversations&days=${days}`}
            className="ml-1 flex items-center gap-1.5 text-sm text-indigo-400 hover:text-indigo-300 transition-colors px-2 py-1.5"
          >
            <DownloadIcon className="w-3.5 h-3.5" />
            CSV
          </a>
        </div>
      </div>

      {loading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4 animate-pulse">
                <div className="h-2.5 w-20 bg-slate-700 rounded mb-3" />
                <div className="h-7 w-14 bg-slate-700 rounded" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-5 animate-pulse h-56" />
            ))}
          </div>
        </div>
      ) : kpis ? (
        <div className="space-y-6">
          {/* KPI cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <StatCard label="Conversaciones" value={kpis.totalConversations} />
            <StatCard label="Auth exitosa" value={kpis.authPassed} accent="text-emerald-400" />
            <StatCard label="Handoffs" value={kpis.handoffs} accent="text-blue-400" />
            <StatCard label="Escalados" value={kpis.escalations} accent="text-amber-400" />
            <StatCard label="Duración prom." value={formatDuration(kpis.avgDurationSec)} />
            <StatCard
              label="NPS prom."
              value={kpis.nps.avg !== null ? kpis.nps.avg : "N/A"}
              sub={`${kpis.nps.count} respuestas`}
              accent={kpis.nps.avg !== null ? (kpis.nps.avg >= 7 ? "text-emerald-400" : "text-amber-400") : undefined}
            />
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-5">
              <SectionTitle>Por vertical</SectionTitle>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={Object.entries(kpis.byVertical).map(([name, value]) => ({ name, value }))}
                    cx="50%"
                    cy="50%"
                    outerRadius={72}
                    innerRadius={36}
                    dataKey="value"
                    paddingAngle={3}
                    label={({ name, value }) => `${name}: ${value}`}
                  >
                    {Object.keys(kpis.byVertical).map((key, i) => (
                      <Cell key={i} fill={VERTICAL_COLORS[key] ?? CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-5">
              <SectionTitle>Por canal</SectionTitle>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={Object.entries(kpis.byChannel).map(([name, value]) => ({ name, value }))}>
                  <XAxis dataKey="name" stroke="#475569" tick={{ fill: "#94a3b8", fontSize: 12 }} />
                  <YAxis stroke="#475569" tick={{ fill: "#94a3b8", fontSize: 12 }} allowDecimals={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="value" fill="#6366f1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-5">
              <SectionTitle>Por disposición</SectionTitle>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart
                  data={Object.entries(kpis.byDisposition).map(([name, value]) => ({ name, value }))}
                  layout="vertical"
                >
                  <XAxis type="number" stroke="#475569" tick={{ fill: "#94a3b8", fontSize: 12 }} allowDecimals={false} />
                  <YAxis type="category" dataKey="name" stroke="#475569" tick={{ fill: "#94a3b8", fontSize: 12 }} width={90} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="value" fill="#10b981" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Appointments */}
          {Object.keys(kpis.appointments).length > 0 && (
            <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-5">
              <SectionTitle>Citas por estado</SectionTitle>
              <div className="flex flex-wrap gap-8">
                {Object.entries(kpis.appointments).map(([status, count]) => (
                  <div key={status} className="flex flex-col items-center">
                    <span className="text-2xl font-bold text-white tabular-nums">{count}</span>
                    <span className="text-xs text-slate-500 mt-1">{status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <p className="text-slate-500 text-center mt-20">No hay datos disponibles</p>
      )}
    </div>
  );
}
