// Polls OutboundJob table every 15 seconds and emits SSE events to connected clients.
// Designed for demo use; runs inside the Next.js process.

import cron from "node-cron";
import { prisma } from "@/lib/db/prisma";

// In-memory registry of SSE streams keyed by customerId
const streams = new Map<string, Set<(data: string) => void>>();

export function registerStream(customerId: string, send: (data: string) => void) {
  if (!streams.has(customerId)) streams.set(customerId, new Set());
  streams.get(customerId)!.add(send);
  return () => {
    streams.get(customerId)?.delete(send);
    if (streams.get(customerId)?.size === 0) streams.delete(customerId);
  };
}

export function notifyCustomer(customerId: string, payload: unknown) {
  const senders = streams.get(customerId);
  if (!senders) return false;
  const data = JSON.stringify(payload);
  senders.forEach((send) => send(data));
  return true;
}

let schedulerStarted = false;

export function startOutboundScheduler() {
  if (schedulerStarted) return;
  schedulerStarted = true;

  cron.schedule("*/15 * * * * *", async () => {
    try {
      const now = new Date();
      const dueJobs = await prisma.outboundJob.findMany({
        where: { status: "PENDING", scheduledAt: { lte: now } },
        include: { customer: true },
        take: 20,
      });

      for (const job of dueJobs) {
        const reached = notifyCustomer(job.customerId, {
          event: "incoming_call",
          jobId: job.id,
          type: job.type,
          context: job.context,
          customerName: job.customer.name,
        });

        await prisma.outboundJob.update({
          where: { id: job.id },
          data: { status: reached ? "RINGING" : "MISSED" },
        });
      }
    } catch (err) {
      console.error("[scheduler] error:", err);
    }
  });

  console.log("[scheduler] Outbound scheduler started");
}
