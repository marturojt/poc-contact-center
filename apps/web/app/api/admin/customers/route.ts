import { prisma } from "@/lib/db/prisma";

export async function GET() {
  const customers = await prisma.customer.findMany({
    select: { id: true, customerId: true, name: true, vertical: true },
    orderBy: [{ vertical: "asc" }, { name: "asc" }],
  });
  return Response.json(customers);
}
