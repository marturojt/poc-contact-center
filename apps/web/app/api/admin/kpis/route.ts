import { NextRequest } from "next/server";
import { getKpis } from "@/lib/reports/kpis";

export async function GET(req: NextRequest) {
  const days = parseInt(req.nextUrl.searchParams.get("days") ?? "7", 10);
  const data = await getKpis(days);
  return Response.json(data);
}
