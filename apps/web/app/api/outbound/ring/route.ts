// SSE endpoint: customer browser subscribes here to receive incoming call notifications.
import { NextRequest } from "next/server";
import { registerStream, startOutboundScheduler } from "@/lib/scheduler/outboundScheduler";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const customerId = req.nextUrl.searchParams.get("customerId");
  if (!customerId) return new Response("customerId required", { status: 400 });

  startOutboundScheduler();

  const encoder = new TextEncoder();
  let unregister: (() => void) | undefined;

  const stream = new ReadableStream({
    start(controller) {
      // heartbeat every 30s to keep connection alive
      const heartbeat = setInterval(() => {
        controller.enqueue(encoder.encode(": heartbeat\n\n"));
      }, 30_000);

      const send = (data: string) => {
        controller.enqueue(encoder.encode(`data: ${data}\n\n`));
      };

      unregister = registerStream(customerId, send);

      req.signal.addEventListener("abort", () => {
        clearInterval(heartbeat);
        unregister?.();
        controller.close();
      });
    },
    cancel() {
      unregister?.();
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
