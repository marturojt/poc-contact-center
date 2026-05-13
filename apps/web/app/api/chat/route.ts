// Text mode streaming chat endpoint.
// Manages conversation state server-side; client sends message + conversationId + agentName.

import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { runAgentTurn } from "@/lib/runtime/agentLoop";
import { ROUTER_SYSTEM_PROMPT } from "@/lib/agents/router";
import { STATUS_SYSTEM_PROMPT } from "@/lib/agents/status";
import { APPOINTMENTS_SYSTEM_PROMPT } from "@/lib/agents/appointments";
import { DATA_UPDATE_SYSTEM_PROMPT } from "@/lib/agents/dataUpdate";
import { OUTBOUND_SYSTEM_PROMPT } from "@/lib/agents/outbound";
import type OpenAI from "openai";

const agentPrompts: Record<string, string> = {
  router: ROUTER_SYSTEM_PROMPT,
  status_agent: STATUS_SYSTEM_PROMPT,
  appointment_agent: APPOINTMENTS_SYSTEM_PROMPT,
  data_update_agent: DATA_UPDATE_SYSTEM_PROMPT,
  outbound_agent: OUTBOUND_SYSTEM_PROMPT,
};

export async function POST(req: NextRequest) {
  const body = await req.json();
  const userMessage: string = body.message;
  const agentName: string = body.agentName ?? "router";
  const previousMessages: OpenAI.Chat.ChatCompletionMessageParam[] = body.messages ?? [];
  const outboundJobId: string | undefined = body.outboundJobId;

  let conversationId: string = body.conversationId;

  // Create conversation if first message
  if (!conversationId) {
    const conv = await prisma.conversation.create({
      data: {
        channel: "TEXT",
        direction: outboundJobId ? "OUTBOUND" : "INBOUND",
        agentName,
        outboundJobId: outboundJobId ?? null,
      },
    });
    conversationId = conv.id;
  }

  // Persist user turn
  await prisma.conversationTurn.create({
    data: { conversationId, role: "USER", content: userMessage },
  });

  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    ...previousMessages,
    { role: "user", content: userMessage },
  ];

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let reply = "";
      let updatedMessages: OpenAI.Chat.ChatCompletionMessageParam[] = [];
      let newAgentName = agentName;

      try {
        const result = await runAgentTurn({
          agentName,
          systemPrompt: agentPrompts[agentName] ?? ROUTER_SYSTEM_PROMPT,
          messages,
          ctx: { conversationId },
          onToken: (token) => {
            reply += token;
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "token", token })}\n\n`));
          },
        });

        updatedMessages = result.messages;

        // Detect agent handoff from events
        const lastHandoff = await prisma.conversationEvent.findFirst({
          where: { conversationId, type: "AGENT_HANDOFF" },
          orderBy: { ts: "desc" },
        });
        if (lastHandoff && typeof (lastHandoff.payload as Record<string, unknown>).target === "string") {
          newAgentName = (lastHandoff.payload as Record<string, unknown>).target as string;
        }

        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({
              type: "done",
              conversationId,
              agentName: newAgentName,
              messages: updatedMessages,
            })}\n\n`
          )
        );
      } catch (err) {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ type: "error", error: String(err) })}\n\n`)
        );
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
