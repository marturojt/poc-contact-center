"use client";

import { useState, useEffect } from "react";
import { addSeconds } from "date-fns";

type Customer = { id: string; customerId: string; name: string; vertical: string };
type OutboundJob = {
  id: string;
  type: string;
  scheduledAt: string;
  status: string;
  customer: { name: string; customerId: string; vertical: string };
  context: Record<string, unknown>;
};

const JOB_TYPE_LABEL: Record<string, string> = {
  PAYMENT_REMINDER: "Recordatorio de pago",
  NPS: "Encuesta NPS",
  CONFIRMATION: "Confirmación de cita",
  SURVEY: "Encuesta",
};

const STATUS_BADGE: Record<string, string> = {
  PENDING: "bg-amber-900/30 text-amber-300 border-amber-700/40",
  RINGING: "bg-blue-900/30 text-blue-300 border-blue-700/40 animate-pulse",
  COMPLETED: "bg-emerald-900/30 text-emerald-300 border-emerald-700/40",
  MISSED: "bg-red-900/30 text-red-300 border-red-700/40",
};

const DownloadIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
    <polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" />
  </svg>
);

const inputClass = "w-full bg-slate-800 border border-slate-700/60 rounded-lg px-3 py-2.5 text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50";
const labelClass = "block text-xs font-medium text-slate-400 mb-1.5";

export default function OutboundPage() {
  const [jobs, setJobs] = useState<OutboundJob[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [form, setForm] = useState({
    customerId: "",
    type: "NPS" as string,
    delaySeconds: 15,
    amount: "",
    dueDate: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    fetch("/api/admin/customers").then((r) => r.json()).then(setCustomers);
  }, []);

  useEffect(() => {
    fetch("/api/outbound/jobs").then((r) => r.json()).then(setJobs);
  }, [refreshTick]);

  useEffect(() => {
    const timer = setInterval(() => setRefreshTick((t) => t + 1), 10_000);
    return () => clearInterval(timer);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.customerId) return;
    setSubmitting(true);

    const scheduledAt = addSeconds(new Date(), form.delaySeconds).toISOString();
    const context: Record<string, unknown> = {};
    if (form.amount) context.amount = form.amount;
    if (form.dueDate) context.dueDate = form.dueDate;

    await fetch("/api/outbound/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customerId: form.customerId, type: form.type, scheduledAt, context }),
    });

    setSubmitting(false);
    setRefreshTick((t) => t + 1);
    setForm((f) => ({ ...f, customerId: "", amount: "", dueDate: "" }));
  };

  return (
    <div className="p-6 space-y-8 max-w-4xl">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-white">Salientes</h1>
          <p className="text-xs text-slate-500 mt-0.5">Programa y monitorea llamadas outbound</p>
        </div>
        <a
          href="/api/admin/export?type=outbound&days=30"
          className="flex items-center gap-1.5 text-sm text-indigo-400 hover:text-indigo-300 transition-colors"
        >
          <DownloadIcon className="w-3.5 h-3.5" />
          CSV
        </a>
      </div>

      {/* Schedule form */}
      <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6">
        <h2 className="text-sm font-semibold text-slate-300 mb-5">Programar llamada saliente</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Cliente</label>
              <select
                className={inputClass}
                value={form.customerId}
                onChange={(e) => setForm((f) => ({ ...f, customerId: e.target.value }))}
                required
              >
                <option value="">Selecciona un cliente</option>
                {["SEGUROS", "BANCA", "TELCO"].map((v) => (
                  <optgroup key={v} label={v}>
                    {customers.filter((c) => c.vertical === v).map((c) => (
                      <option key={c.id} value={c.id}>{c.name} ({c.customerId})</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Tipo de llamada</label>
              <select
                className={inputClass}
                value={form.type}
                onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
              >
                {Object.entries(JOB_TYPE_LABEL).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Disparar en (segundos desde ahora)</label>
              <input
                type="number"
                min={5}
                max={3600}
                value={form.delaySeconds}
                onChange={(e) => setForm((f) => ({ ...f, delaySeconds: parseInt(e.target.value) }))}
                className={inputClass}
              />
            </div>

            {form.type === "PAYMENT_REMINDER" && (
              <>
                <div>
                  <label className={labelClass}>Monto (opcional)</label>
                  <input
                    type="text"
                    placeholder="$1,500.00"
                    value={form.amount}
                    onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Fecha límite (opcional)</label>
                  <input
                    type="date"
                    value={form.dueDate}
                    onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))}
                    className={inputClass}
                  />
                </div>
              </>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting || !form.customerId}
            className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed px-6 py-2.5 rounded-lg text-sm font-medium transition-colors"
          >
            {submitting ? "Programando..." : "Programar llamada"}
          </button>
        </form>
      </div>

      {/* Jobs table */}
      <div>
        <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">Historial</h2>
        {jobs.length === 0 ? (
          <p className="text-slate-600 text-sm py-8 text-center">Sin llamadas programadas</p>
        ) : (
          <div className="rounded-xl border border-slate-700/50 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-800/80">
                <tr>
                  {["Cliente", "Vertical", "Tipo", "Programada", "Estado"].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/50">
                {jobs.map((j) => (
                  <tr key={j.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3 text-slate-200 font-medium">{j.customer.name}</td>
                    <td className="px-4 py-3 text-slate-500 text-xs">{j.customer.vertical}</td>
                    <td className="px-4 py-3 text-slate-400">{JOB_TYPE_LABEL[j.type] ?? j.type}</td>
                    <td className="px-4 py-3 text-slate-400 tabular-nums">
                      {new Date(j.scheduledAt).toLocaleString("es-MX", { dateStyle: "short", timeStyle: "short" })}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${STATUS_BADGE[j.status] ?? "text-slate-400 border-slate-700"}`}>
                        {j.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
