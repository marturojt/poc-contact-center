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

const STATUS_COLOR: Record<string, string> = {
  PENDING: "text-yellow-400",
  RINGING: "text-blue-400",
  COMPLETED: "text-green-400",
  MISSED: "text-red-400",
};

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

  // Auto-refresh every 10s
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
      body: JSON.stringify({
        customerId: form.customerId,
        type: form.type,
        scheduledAt,
        context,
      }),
    });

    setSubmitting(false);
    setRefreshTick((t) => t + 1);
    setForm((f) => ({ ...f, customerId: "", amount: "", dueDate: "" }));
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <header className="border-b border-gray-800 px-6 py-4 flex items-center gap-4">
        <a href="/admin/dashboard" className="text-gray-500 hover:text-white text-sm">← Dashboard</a>
        <h1 className="text-lg font-semibold">Outbound — Llamadas salientes</h1>
        <a
          href="/api/admin/export?type=outbound&days=30"
          className="ml-auto text-sm text-blue-400 hover:text-blue-300"
        >
          ↓ CSV
        </a>
      </header>

      <main className="p-6 max-w-4xl mx-auto space-y-8">
        {/* Schedule form */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">
            Programar llamada saliente
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Cliente</label>
                <select
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white"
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
                <label className="block text-xs text-gray-500 mb-1">Tipo de llamada</label>
                <select
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white"
                  value={form.type}
                  onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
                >
                  {Object.entries(JOB_TYPE_LABEL).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-gray-500 mb-1">
                  Disparar en (segundos desde ahora)
                </label>
                <input
                  type="number"
                  min={5}
                  max={3600}
                  value={form.delaySeconds}
                  onChange={(e) => setForm((f) => ({ ...f, delaySeconds: parseInt(e.target.value) }))}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white"
                />
              </div>

              {form.type === "PAYMENT_REMINDER" && (
                <>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Monto (opcional)</label>
                    <input
                      type="text"
                      placeholder="$1,500.00"
                      value={form.amount}
                      onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                      className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Fecha límite (opcional)</label>
                    <input
                      type="date"
                      value={form.dueDate}
                      onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))}
                      className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white"
                    />
                  </div>
                </>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting || !form.customerId}
              className="bg-blue-600 hover:bg-blue-500 disabled:opacity-40 px-6 py-2 rounded-lg text-sm font-medium transition-colors"
            >
              {submitting ? "Programando..." : "Programar llamada"}
            </button>
          </form>
        </div>

        {/* Jobs table */}
        <div>
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">
            Historial de llamadas salientes
          </h2>
          {jobs.length === 0 ? (
            <p className="text-gray-600 text-sm">Sin llamadas programadas</p>
          ) : (
            <div className="rounded-xl border border-gray-800 overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-900 text-gray-500 text-xs uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3 text-left">Cliente</th>
                    <th className="px-4 py-3 text-left">Tipo</th>
                    <th className="px-4 py-3 text-left">Programada</th>
                    <th className="px-4 py-3 text-left">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {jobs.map((j) => (
                    <tr key={j.id} className="hover:bg-gray-900/50 transition-colors">
                      <td className="px-4 py-3 text-white">
                        {j.customer.name}
                        <span className="text-gray-500 ml-1 text-xs">({j.customer.vertical})</span>
                      </td>
                      <td className="px-4 py-3 text-gray-400">{JOB_TYPE_LABEL[j.type] ?? j.type}</td>
                      <td className="px-4 py-3 text-gray-400">
                        {new Date(j.scheduledAt).toLocaleString("es-MX", { dateStyle: "short", timeStyle: "short" })}
                      </td>
                      <td className={`px-4 py-3 font-medium ${STATUS_COLOR[j.status] ?? "text-gray-400"}`}>
                        {j.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
