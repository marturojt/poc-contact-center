// Proxies the WebRTC SDP offer to OpenAI and returns the answer.
// Running server-side ensures no browser extension headers (e.g. openai-beta: realtime=v1)
// can interfere with the GA Realtime endpoint.

import { NextRequest } from "next/server";

export async function POST(req: NextRequest) {
  const { sdp, clientSecret } = await req.json();

  const res = await fetch("https://api.openai.com/v1/realtime", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${clientSecret}`,
      "Content-Type": "application/sdp",
    },
    body: sdp,
  });

  if (!res.ok) {
    const errText = await res.text();
    return Response.json({ error: errText }, { status: res.status });
  }

  let answerSdp = await res.text();
  if (answerSdp.trimStart().startsWith("{")) {
    try { answerSdp = (JSON.parse(answerSdp) as { sdp: string }).sdp ?? answerSdp; } catch {}
  }

  return new Response(answerSdp, { headers: { "Content-Type": "application/sdp" } });
}
