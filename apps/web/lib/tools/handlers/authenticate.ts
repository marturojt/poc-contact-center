import { prisma } from "@/lib/db/prisma";
import { logEvent } from "./shared";

export async function authenticate_customer(
  args: { customerId: string; dob: string },
  conversationId: string
) {
  const customer = await prisma.customer.findUnique({
    where: { customerId: args.customerId },
    include: { account: true, policy: true },
  });

  if (!customer) {
    await logEvent(conversationId, "AUTH_FAILED", { reason: "customer_not_found", customerId: args.customerId });
    return { success: false, error: "Cliente no encontrado. Verifica tu número de cliente." };
  }

  // Compare dob (ignore time)
  const inputDob = new Date(args.dob);
  const storedDob = new Date(customer.dob);
  const match =
    inputDob.getUTCFullYear() === storedDob.getUTCFullYear() &&
    inputDob.getUTCMonth() === storedDob.getUTCMonth() &&
    inputDob.getUTCDate() === storedDob.getUTCDate();

  if (!match) {
    await logEvent(conversationId, "AUTH_FAILED", { reason: "dob_mismatch", customerId: args.customerId });
    return { success: false, error: "La fecha de nacimiento no coincide. Por favor verifica tus datos." };
  }

  await logEvent(conversationId, "AUTH_PASSED", {
    customerId: customer.id,
    customerName: customer.name,
    vertical: customer.vertical,
  });

  // Update conversation with customer info
  await prisma.conversation.update({
    where: { id: conversationId },
    data: { customerId: customer.id, vertical: customer.vertical },
  });

  return {
    success: true,
    customer: {
      id: customer.id,
      customerId: customer.customerId,
      name: customer.name,
      vertical: customer.vertical,
      phone: customer.phone,
      email: customer.email,
    },
  };
}
