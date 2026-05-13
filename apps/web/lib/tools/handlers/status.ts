import { prisma } from "@/lib/db/prisma";

export async function get_account_status(args: { customerId: string }) {
  const account = await prisma.account.findUnique({
    where: { customerId: args.customerId },
    include: { customer: { select: { name: true, vertical: true } } },
  });

  if (!account) return { error: "No se encontró información de cuenta para este cliente." };

  return {
    product: account.product,
    status: account.status,
    currency: account.currency,
    balance: Number(account.balance),
    creditLimit: account.creditLimit ? Number(account.creditLimit) : null,
    cutDate: account.cutDate?.toISOString().split("T")[0] ?? null,
    paymentDate: account.paymentDate?.toISOString().split("T")[0] ?? null,
  };
}

export async function get_claim_tracking(args: { customerId: string; trackingCode?: string }) {
  const where = args.trackingCode
    ? { customerId: args.customerId, trackingCode: args.trackingCode }
    : undefined;

  const claim = args.trackingCode
    ? await prisma.claim.findFirst({ where })
    : await prisma.claim.findFirst({
        where: { customerId: args.customerId },
        orderBy: { createdAt: "desc" },
      });

  if (!claim) return { error: "No se encontró el siniestro indicado." };

  return {
    trackingCode: claim.trackingCode,
    type: claim.type,
    status: claim.status,
    description: claim.description,
    statusHistory: claim.statusHistory,
    createdAt: claim.createdAt.toISOString().split("T")[0],
  };
}

export async function get_procedure_status(args: { customerId: string; trackingCode?: string }) {
  const procedure = args.trackingCode
    ? await prisma.procedure.findFirst({
        where: { customerId: args.customerId, trackingCode: args.trackingCode },
      })
    : await prisma.procedure.findFirst({
        where: { customerId: args.customerId },
        orderBy: { createdAt: "desc" },
      });

  if (!procedure) return { error: "No se encontró el trámite indicado." };

  return {
    trackingCode: procedure.trackingCode,
    type: procedure.type,
    status: procedure.status,
    statusHistory: procedure.statusHistory,
    createdAt: procedure.createdAt.toISOString().split("T")[0],
  };
}

export async function get_policy_info(args: { customerId: string }) {
  const policy = await prisma.policy.findUnique({
    where: { customerId: args.customerId },
  });

  if (!policy) return { error: "No se encontró póliza para este cliente." };

  return {
    policyNumber: policy.policyNumber,
    type: policy.type,
    status: policy.status,
    premium: Number(policy.premium),
    startDate: policy.startDate.toISOString().split("T")[0],
    endDate: policy.endDate.toISOString().split("T")[0],
    beneficiaries: policy.beneficiaries,
  };
}
