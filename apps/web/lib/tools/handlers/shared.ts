import { prisma } from "@/lib/db/prisma";
import type { EventType } from "@/app/generated/prisma/client";

export async function logEvent(
  conversationId: string,
  type: EventType,
  payload: Record<string, unknown>
) {
  await prisma.conversationEvent.create({
    data: { conversationId, type, payload: payload as never },
  });
}

export async function logTool(
  conversationId: string,
  toolName: string,
  args: unknown,
  result: unknown
) {
  await prisma.conversationTurn.create({
    data: {
      conversationId,
      role: "TOOL",
      content: `Tool: ${toolName}`,
      toolName,
      toolArgs: args as never,
      toolResult: result as never,
    },
  });
  await logEvent(conversationId, "TOOL_CALLED", { toolName, args });
}
