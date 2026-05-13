import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { subDays } from "date-fns";

export async function GET(req: NextRequest) {
  const type = req.nextUrl.searchParams.get("type") ?? "conversations";
  const days = parseInt(req.nextUrl.searchParams.get("days") ?? "30", 10);
  const since = subDays(new Date(), days);

  let csv = "";

  if (type === "conversations") {
    const rows = await prisma.conversation.findMany({
      where: { startedAt: { gte: since } },
      include: { customer: { select: { name: true, customerId: true } }, nps: true },
      orderBy: { startedAt: "desc" },
    });

    csv = [
      "id,customer_id,customer_name,vertical,channel,direction,agent_name,started_at,ended_at,duration_sec,disposition_code,nps_score",
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ...rows.map((r: any) =>
        [
          r.id,
          r.customer?.customerId ?? "",
          r.customer?.name ?? "",
          r.vertical ?? "",
          r.channel,
          r.direction,
          r.agentName ?? "",
          r.startedAt.toISOString(),
          r.endedAt?.toISOString() ?? "",
          r.durationSec ?? "",
          r.dispositionCode ?? "",
          r.nps?.score ?? "",
        ].join(",")
      ),
    ].join("\n");
  } else if (type === "outbound") {
    const rows = await prisma.outboundJob.findMany({
      where: { createdAt: { gte: since } },
      include: { customer: { select: { name: true, customerId: true, vertical: true } } },
      orderBy: { scheduledAt: "desc" },
    });

    csv = [
      "id,customer_id,customer_name,vertical,type,scheduled_at,status,created_at",
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ...rows.map((r: any) =>
        [
          r.id,
          r.customer.customerId,
          r.customer.name,
          r.customer.vertical,
          r.type,
          r.scheduledAt.toISOString(),
          r.status,
          r.createdAt.toISOString(),
        ].join(",")
      ),
    ].join("\n");
  } else {
    return Response.json({ error: "Invalid type" }, { status: 400 });
  }

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="${type}_export.csv"`,
    },
  });
}
