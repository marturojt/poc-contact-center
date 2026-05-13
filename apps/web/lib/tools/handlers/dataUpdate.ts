import { prisma } from "@/lib/db/prisma";

export async function update_contact_data(args: {
  customerId: string;
  field: "phone" | "email" | "address";
  newValue: string;
}) {
  await prisma.customer.update({
    where: { id: args.customerId },
    data: { [args.field]: args.newValue },
  });

  return { success: true, field: args.field, newValue: args.newValue };
}

export async function update_beneficiary(args: {
  customerId: string;
  beneficiary: { name: string; relation: string; percentage: number };
}) {
  const policy = await prisma.policy.findUnique({ where: { customerId: args.customerId } });
  if (!policy) return { success: false, error: "No se encontró póliza activa para este cliente." };

  const current = (policy.beneficiaries as Array<{ name: string; relation: string; percentage: number }>) ?? [];

  // Replace if same name exists, otherwise append
  const existingIdx = current.findIndex((b) => b.name.toLowerCase() === args.beneficiary.name.toLowerCase());
  if (existingIdx >= 0) {
    current[existingIdx] = args.beneficiary;
  } else {
    current.push(args.beneficiary);
  }

  const total = current.reduce((sum, b) => sum + b.percentage, 0);
  if (total > 100) {
    return { success: false, error: `Los porcentajes suman ${total}%. El total no puede exceder 100%.` };
  }

  await prisma.policy.update({
    where: { customerId: args.customerId },
    data: { beneficiaries: current },
  });

  return { success: true, beneficiaries: current };
}
