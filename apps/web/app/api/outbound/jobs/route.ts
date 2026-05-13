import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import type { OutboundJobType, Vertical } from "@/app/generated/prisma/client";

export async function GET(req: NextRequest) {
  const verticalParam = req.nextUrl.searchParams.get("vertical") as Vertical | null;
  const jobs = await prisma.outboundJob.findMany({
    where: verticalParam ? { customer: { vertical: verticalParam } } : {},
    include: { customer: { select: { name: true, customerId: true, vertical: true } } },
    orderBy: { scheduledAt: "desc" },
    take: 50,
  });
  return Response.json(jobs);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { customerId, type, scheduledAt, context } = body as {
    customerId: string;
    type: OutboundJobType;
    scheduledAt: string;
    context?: Record<string, unknown>;
  };

  const customer = await prisma.customer.findUnique({ where: { id: customerId } });
  if (!customer) return Response.json({ error: "Customer not found" }, { status: 404 });

  const job = await prisma.outboundJob.create({
    data: {
      customerId,
      type,
      scheduledAt: new Date(scheduledAt),
      context: (context ?? {}) as never,
    },
    include: { customer: { select: { name: true, customerId: true, vertical: true } } },
  });

  return Response.json(job, { status: 201 });
}
