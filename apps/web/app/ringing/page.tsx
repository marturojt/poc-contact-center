"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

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

  const typeLabel: Record<string, string> = {
    PAYMENT_REMINDER: "Recordatorio de pago",
    NPS: "Encuesta de satisfacción",
    CONFIRMATION: "Confirmación de cita",
    SURVEY: "Encuesta",
  };

  if (!isRinging || !jobData) {
    return (
      <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center">
        <p className="text-gray-500">Sin llamadas entrantes</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col items-center justify-center gap-8">
      <div className="w-32 h-32 rounded-full bg-blue-600 flex items-center justify-center text-5xl animate-bounce shadow-[0_0_60px_rgba(37,99,235,0.6)]">
        📞
      </div>

      <div className="text-center">
        <p className="text-2xl font-bold">Llamada entrante</p>
        <p className="text-gray-400 mt-1">{typeLabel[jobData.type] ?? jobData.type}</p>
        <p className="text-sm text-gray-600 mt-1">Asistente IA — {jobData.customerName}</p>
      </div>

      <div className="flex gap-6">
        <button
          onClick={decline}
          className="w-16 h-16 rounded-full bg-red-600 hover:bg-red-500 flex items-center justify-center text-2xl shadow-lg transition-all"
        >
          📵
        </button>
        <button
          onClick={accept}
          className="w-16 h-16 rounded-full bg-green-600 hover:bg-green-500 flex items-center justify-center text-2xl shadow-lg transition-all"
        >
          📞
        </button>
      </div>
    </div>
  );
}
