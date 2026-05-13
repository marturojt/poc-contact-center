// Issues an ephemeral OpenAI Realtime session token for the browser WebRTC connection.
// The browser never sees the main API key.

import { NextRequest } from "next/server";
import OpenAI from "openai";
import { prisma } from "@/lib/db/prisma";
import { getToolsForAgent } from "@/lib/tools/schemas";
import { ROUTER_SYSTEM_PROMPT } from "@/lib/agents/router";
import { STATUS_SYSTEM_PROMPT } from "@/lib/agents/status";
import { APPOINTMENTS_SYSTEM_PROMPT } from "@/lib/agents/appointments";
import { DATA_UPDATE_SYSTEM_PROMPT } from "@/lib/agents/dataUpdate";
import { OUTBOUND_SYSTEM_PROMPT } from "@/lib/agents/outbound";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const agentPrompts: Record<string, string> = {
  router: ROUTER_SYSTEM_PROMPT,
  status_agent: STATUS_SYSTEM_PROMPT,
  appointment_agent: APPOINTMENTS_SYSTEM_PROMPT,
  data_update_agent: DATA_UPDATE_SYSTEM_PROMPT,
  outbound_agent: OUTBOUND_SYSTEM_PROMPT,
};

export async function POST(req: NextRequest) {
  const body = await req.json();
  const agentName: string = body.agentName ?? "router";
  const customerId: string | undefined = body.customerId;
  const outboundJobId: string | undefined = body.outboundJobId;

  const systemPrompt = agentPrompts[agentName] ?? ROUTER_SYSTEM_PROMPT;

  // Create conversation record
  const conversation = await prisma.conversation.create({
    data: {
      channel: "VOICE",
      direction: outboundJobId ? "OUTBOUND" : "INBOUND",
      agentName,
      customerId: customerId ?? null,
      outboundJobId: outboundJobId ?? null,
    },
  });

  const tools = getToolsForAgent(agentName).map(({ name, description, parameters }) => ({
    type: "function" as const,
    name,
    description,
    parameters,
  }));

  const model = process.env.OPENAI_REALTIME_MODEL ?? "gpt-realtime";

  const response = await openai.realtime.clientSecrets.create({
    session: {
      type: "realtime",
      model,
      instructions: systemPrompt,
      tools,
      tool_choice: "auto",
      audio: {
        input: {
          transcription: { model: "gpt-4o-mini-transcribe" },
          turn_detection: {
            type: "server_vad",
            threshold: 0.5,
            prefix_padding_ms: 300,
            silence_duration_ms: 600,
          },
        },
        output: { voice: "marin" },
      },
    },
  });

  return Response.json({
    client_secret: { value: response.value },
    model,
    conversationId: conversation.id,
    agentName,
  });
}
