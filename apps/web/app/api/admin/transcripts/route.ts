import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import type { Vertical, ConversationChannel } from "@/app/generated/prisma/client";

export async function GET(req: NextRequest) {
  const vertical = req.nextUrl.searchParams.get("vertical") as Vertical | null;
  const channel = req.nextUrl.searchParams.get("channel") as ConversationChannel | null;
  const page = parseInt(req.nextUrl.searchParams.get("page") ?? "1", 10);
  const limit = 20;

  const where = {
    ...(vertical ? { vertical } : {}),
    ...(channel ? { channel } : {}),
  };

  const [conversations, total] = await Promise.all([
    prisma.conversation.findMany({
      where,
      include: {
        customer: { select: { name: true, customerId: true } },
        nps: { select: { score: true } },
        _count: { select: { turns: true, events: true } },
      },
      orderBy: { startedAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.conversation.count({ where }),
  ]);

  return Response.json({ conversations, total, page, limit });
}
