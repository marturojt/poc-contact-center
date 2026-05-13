import { prisma } from "@/lib/db/prisma";

export async function confirm_payment_reminder(args: {
  customerId: string;
  action: "will_pay" | "already_paid" | "needs_extension" | "disputes_charge";
  notes?: string;
}) {
  await prisma.conversationEvent.create({
    data: {
      // We'll link to the conversation from the dispatcher
      conversationId: "pending",
      type: "TOOL_CALLED",
      payload: { tool: "confirm_payment_reminder", ...args },
    },
  }).catch(() => null); // best-effort; dispatcher links properly

  return {
    success: true,
    action: args.action,
    message:
      args.action === "already_paid"
        ? "Gracias por informarnos. Registraremos el pago como recibido."
        : args.action === "will_pay"
        ? "Perfecto, te recordamos que tienes hasta la fecha indicada para realizar el pago."
        : args.action === "needs_extension"
        ? "Entendemos tu situación. Un asesor revisará tu solicitud de prórroga."
        : "Gracias por avisarnos. Un asesor revisará tu caso.",
  };
}

export async function submit_nps(args: {
  conversationId: string;
  score: number;
  comment?: string;
}) {
  // Upsert NPS response
  await prisma.npsResponse.upsert({
    where: { conversationId: args.conversationId },
    create: { conversationId: args.conversationId, score: args.score, comment: args.comment },
    update: { score: args.score, comment: args.comment },
  });

  return { success: true, score: args.score };
}
