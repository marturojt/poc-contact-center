import { prisma } from "@/lib/db/prisma";
import { subDays } from "date-fns";

export async function getKpis(days: number = 7) {
  const since = subDays(new Date(), days);

  const [
    totalConversations,
    byChannel,
    byVertical,
    byDisposition,
    avgDuration,
    authEvents,
    handoffEvents,
    escalationEvents,
    npsAgg,
    appointmentCounts,
  ] = await Promise.all([
    prisma.conversation.count({ where: { startedAt: { gte: since } } }),

    prisma.conversation.groupBy({
      by: ["channel"],
      where: { startedAt: { gte: since } },
      _count: { _all: true },
    }),

    prisma.conversation.groupBy({
      by: ["vertical"],
      where: { startedAt: { gte: since } },
      _count: { _all: true },
    }),

    prisma.conversation.groupBy({
      by: ["dispositionCode"],
      where: { startedAt: { gte: since }, dispositionCode: { not: null } },
      _count: { _all: true },
    }),

    prisma.conversation.aggregate({
      where: { startedAt: { gte: since }, durationSec: { not: null } },
      _avg: { durationSec: true },
    }),

    prisma.conversationEvent.count({
      where: { type: "AUTH_PASSED", ts: { gte: since } },
    }),

    prisma.conversationEvent.count({
      where: { type: "AGENT_HANDOFF", ts: { gte: since } },
    }),

    prisma.conversationEvent.count({
      where: { type: "ESCALATED", ts: { gte: since } },
    }),

    prisma.npsResponse.aggregate({
      where: { createdAt: { gte: since } },
      _avg: { score: true },
      _count: { _all: true },
    }),

    prisma.appointment.groupBy({
      by: ["status"],
      where: { createdAt: { gte: since } },
      _count: { _all: true },
    }),
  ]);

  return {
    totalConversations,
    byChannel: Object.fromEntries(byChannel.map((r) => [r.channel as string, r._count._all])),
    byVertical: Object.fromEntries(byVertical.map((r) => [(r.vertical ?? "UNKNOWN") as string, r._count._all])),
    byDisposition: Object.fromEntries(byDisposition.map((r) => [(r.dispositionCode ?? "UNKNOWN") as string, r._count._all])),
    avgDurationSec: Math.round((avgDuration._avg.durationSec as number | null) ?? 0),
    authPassed: authEvents,
    handoffs: handoffEvents,
    escalations: escalationEvents,
    nps: {
      avg: npsAgg._avg.score ? Math.round(npsAgg._avg.score * 10) / 10 : null,
      count: npsAgg._count._all,
    },
    appointments: Object.fromEntries(appointmentCounts.map((r) => [r.status as string, r._count._all])),
  };
}
