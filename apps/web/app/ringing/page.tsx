"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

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

const TYPE_LABEL: Record<string, string> = {
  PAYMENT_REMINDER: "Recordatorio de pago",
  NPS: "Encuesta de satisfacción",
  CONFIRMATION: "Confirmación de cita",
  SURVEY: "Encuesta",
};

export default function RingingPage() {
  const router = useRouter();
  const [jobData, setJobData] = useState<{
    jobId: string;
    type: string;
    customerName: string;
    context: Record<string, unknown>;
  } | null>(null);
  const [isRinging, setIsRinging] = useState(false);

  useEffect(() => {
    const raw = sessionStorage.getItem("pendingCall");
    if (raw) {
      setJobData(JSON.parse(raw));
      setIsRinging(true);
    }
  }, []);

  useEffect(() => {
    if (!isRinging) return;
    const ctx = new AudioContext();
    let stopped = false;
    const ring = () => {
      if (stopped) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 480;
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.setValueAtTime(0, ctx.currentTime + 0.4);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.4);
      setTimeout(ring, 3000);
    };
    ring();
    return () => { stopped = true; ctx.close(); };
  }, [isRinging]);

  const accept = () => {
    setIsRinging(false);
    router.push("/call");
  };

  const decline = () => {
    sessionStorage.removeItem("pendingCall");
    setIsRinging(false);
    setJobData(null);
  };

  if (!isRinging || !jobData) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center gap-3">
        <div className="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center">
          <PhoneIcon className="w-6 h-6 text-slate-500" />
        </div>
        <p className="text-slate-500 text-sm">Sin llamadas entrantes</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center gap-10">
      {/* Pulsing rings + phone icon */}
      <div className="relative flex items-center justify-center" style={{ width: "8rem", height: "8rem" }}>
        <div className="absolute w-32 h-32 rounded-full bg-indigo-500/25 animate-ping" />
        <div className="absolute w-32 h-32 rounded-full bg-indigo-500/15 animate-ping" style={{ animationDelay: "300ms" }} />
        <div className="absolute w-32 h-32 rounded-full bg-indigo-500/8 animate-ping" style={{ animationDelay: "600ms" }} />
        <div className="relative z-10 w-24 h-24 rounded-full bg-indigo-600 shadow-[0_0_40px_rgba(99,102,241,0.4)] flex items-center justify-center">
          <PhoneIcon className="w-10 h-10 text-white" />
        </div>
      </div>

      {/* Call info */}
      <div className="text-center space-y-1">
        <p className="text-2xl font-semibold text-white">Llamada entrante</p>
        <p className="text-slate-400">{TYPE_LABEL[jobData.type] ?? jobData.type}</p>
        <p className="text-sm text-slate-600">Asistente IA · {jobData.customerName}</p>
      </div>

      {/* Action buttons */}
      <div className="flex gap-8">
        <div className="flex flex-col items-center gap-2">
          <button
            onClick={decline}
            className="w-16 h-16 rounded-full bg-red-600 hover:bg-red-500 flex items-center justify-center shadow-lg transition-all hover:shadow-red-500/30 active:scale-95"
          >
            <PhoneOffIcon className="w-7 h-7 text-white" />
          </button>
          <span className="text-xs text-slate-500">Rechazar</span>
        </div>
        <div className="flex flex-col items-center gap-2">
          <button
            onClick={accept}
            className="w-16 h-16 rounded-full bg-emerald-600 hover:bg-emerald-500 flex items-center justify-center shadow-lg transition-all hover:shadow-emerald-500/30 active:scale-95"
          >
            <PhoneIcon className="w-7 h-7 text-white" />
          </button>
          <span className="text-xs text-slate-500">Aceptar</span>
        </div>
      </div>
    </div>
  );
}
