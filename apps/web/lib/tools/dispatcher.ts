// Dispatches tool calls to the correct handler. Channel-agnostic.
import { authenticate_customer } from "./handlers/authenticate";
import { logTool } from "./handlers/shared";
import {
  get_account_status,
  get_claim_tracking,
  get_procedure_status,
  get_policy_info,
} from "./handlers/status";
import {
  list_available_slots,
  list_customer_appointments,
  book_appointment,
  reschedule_appointment,
  cancel_appointment,
  confirm_appointment,
} from "./handlers/appointments";
import { update_contact_data, update_beneficiary } from "./handlers/dataUpdate";
import { confirm_payment_reminder, submit_nps } from "./handlers/outbound";
import { prisma } from "@/lib/db/prisma";

// Injected context per call
export type ToolContext = {
  conversationId: string;
};

export async function dispatchTool(
  name: string,
  args: Record<string, unknown>,
  ctx: ToolContext
): Promise<unknown> {
  let result: unknown;

  switch (name) {
    case "authenticate_customer":
      result = await authenticate_customer(
        args as Parameters<typeof authenticate_customer>[0],
        ctx.conversationId
      );
      break;

    case "transfer_to_agent":
      await prisma.conversationEvent.create({
        data: {
          conversationId: ctx.conversationId,
          type: "AGENT_HANDOFF",
          payload: args as never,
        },
      });
      await prisma.conversation.update({
        where: { id: ctx.conversationId },
        data: { agentName: args.target as string },
      });
      result = { success: true, transferredTo: args.target, reason: args.reason };
      break;

    case "get_account_status":
      result = await get_account_status(args as Parameters<typeof get_account_status>[0]);
      break;

    case "get_claim_tracking":
      result = await get_claim_tracking(args as Parameters<typeof get_claim_tracking>[0]);
      break;

    case "get_procedure_status":
      result = await get_procedure_status(args as Parameters<typeof get_procedure_status>[0]);
      break;

    case "get_policy_info":
      result = await get_policy_info(args as Parameters<typeof get_policy_info>[0]);
      break;

    case "list_available_slots":
      result = await list_available_slots(args as Parameters<typeof list_available_slots>[0]);
      break;

    case "list_customer_appointments":
      result = await list_customer_appointments(args as Parameters<typeof list_customer_appointments>[0]);
      break;

    case "book_appointment":
      result = await book_appointment(args as Parameters<typeof book_appointment>[0]);
      break;

    case "reschedule_appointment":
      result = await reschedule_appointment(args as Parameters<typeof reschedule_appointment>[0]);
      break;

    case "cancel_appointment":
      result = await cancel_appointment(args as Parameters<typeof cancel_appointment>[0]);
      break;

    case "confirm_appointment":
      result = await confirm_appointment(args as Parameters<typeof confirm_appointment>[0]);
      break;

    case "update_contact_data":
      result = await update_contact_data(args as Parameters<typeof update_contact_data>[0]);
      break;

    case "update_beneficiary":
      result = await update_beneficiary(args as Parameters<typeof update_beneficiary>[0]);
      break;

    case "confirm_payment_reminder":
      result = await confirm_payment_reminder(args as Parameters<typeof confirm_payment_reminder>[0]);
      break;

    case "submit_nps":
      result = await submit_nps(args as { conversationId: string; score: number; comment?: string });
      break;

    case "escalate_to_human":
      await prisma.conversationEvent.create({
        data: {
          conversationId: ctx.conversationId,
          type: "ESCALATED",
          payload: args as never,
        },
      });
      await prisma.conversation.update({
        where: { id: ctx.conversationId },
        data: { dispositionCode: "ESCALADO" },
      });
      result = { success: true, message: "Te voy a transferir con un agente humano. Por favor espera." };
      break;

    case "end_call":
      await prisma.conversationEvent.create({
        data: {
          conversationId: ctx.conversationId,
          type: "CALL_ENDED",
          payload: args as never,
        },
      });
      await prisma.conversation.update({
        where: { id: ctx.conversationId },
        data: {
          dispositionCode: args.dispositionCode as string,
          endedAt: new Date(),
        },
      });
      result = { success: true };
      break;

    default:
      result = { error: `Unknown tool: ${name}` };
  }

  await logTool(ctx.conversationId, name, args, result);
  return result;
}
