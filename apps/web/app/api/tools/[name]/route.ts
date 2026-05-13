// Server-side tool execution endpoint called by the Realtime voice session via server-side events.
// The browser emits tool_call events; this server executes them and returns results.

import { NextRequest } from "next/server";
import { dispatchTool } from "@/lib/tools/dispatcher";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ name: string }> }
) {
  const { name } = await params;
  const body = await req.json();
  const { args, conversationId } = body as {
    args: Record<string, unknown>;
    conversationId: string;
  };

  if (!conversationId) {
    return Response.json({ error: "conversationId required" }, { status: 400 });
  }

  const result = await dispatchTool(name, args, { conversationId });
  return Response.json(result);
}
