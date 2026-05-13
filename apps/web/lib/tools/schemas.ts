// Single source of truth for all tool JSON-Schemas used by both voice (Realtime) and text (Chat) channels.
// Each tool also carries a list of agent names that may use it (for whitelist filtering).

export type ToolSchema = {
  type: "function";
  name: string;
  description: string;
  parameters: Record<string, unknown>;
  agents: string[]; // which agents can call this tool
};

export const toolSchemas: ToolSchema[] = [
  // ─── Authentication ──────────────────────────────────────────────────────
  {
    type: "function",
    name: "authenticate_customer",
    description:
      "Authenticate the customer by their customer ID and date of birth. Returns a customer profile on success. Must be called before any account-sensitive operation.",
    parameters: {
      type: "object",
      required: ["customerId", "dob"],
      properties: {
        customerId: { type: "string", description: "Customer ID shown on their card or document (e.g. BAM-001)" },
        dob: { type: "string", description: "Date of birth in YYYY-MM-DD format" },
      },
    },
    agents: ["router"],
  },

  // ─── Routing ─────────────────────────────────────────────────────────────
  {
    type: "function",
    name: "transfer_to_agent",
    description: "Transfer the conversation to a specialist agent once the intent is clear.",
    parameters: {
      type: "object",
      required: ["target", "reason"],
      properties: {
        target: {
          type: "string",
          enum: ["status_agent", "appointment_agent", "data_update_agent"],
          description: "Target specialist agent",
        },
        reason: { type: "string", description: "Brief reason for the transfer (1 sentence)" },
      },
    },
    agents: ["router", "status_agent", "appointment_agent", "data_update_agent", "outbound_agent"],
  },

  // ─── Status queries ───────────────────────────────────────────────────────
  {
    type: "function",
    name: "get_account_status",
    description: "Get the customer's account balance, credit limit, cut date, payment due date, and account status.",
    parameters: {
      type: "object",
      required: ["customerId"],
      properties: {
        customerId: { type: "string" },
      },
    },
    agents: ["status_agent"],
  },
  {
    type: "function",
    name: "get_claim_tracking",
    description: "Get tracking information and status history for an insurance claim (siniestro).",
    parameters: {
      type: "object",
      required: ["customerId"],
      properties: {
        customerId: { type: "string" },
        trackingCode: { type: "string", description: "Claim tracking code. If not provided, returns the most recent claim." },
      },
    },
    agents: ["status_agent"],
  },
  {
    type: "function",
    name: "get_procedure_status",
    description: "Get the status and history of an administrative procedure or request.",
    parameters: {
      type: "object",
      required: ["customerId"],
      properties: {
        customerId: { type: "string" },
        trackingCode: { type: "string", description: "Procedure tracking code. If not provided, returns the most recent procedure." },
      },
    },
    agents: ["status_agent"],
  },
  {
    type: "function",
    name: "get_policy_info",
    description: "Get the customer's insurance policy details including type, status, premium, and beneficiaries.",
    parameters: {
      type: "object",
      required: ["customerId"],
      properties: {
        customerId: { type: "string" },
      },
    },
    agents: ["status_agent", "data_update_agent"],
  },

  // ─── Appointments ─────────────────────────────────────────────────────────
  {
    type: "function",
    name: "list_available_slots",
    description: "List available appointment slots for a given service type within the next 14 days.",
    parameters: {
      type: "object",
      required: ["serviceType", "vertical"],
      properties: {
        serviceType: { type: "string", description: "E.g. PERITAJE, ASESORÍA, INSTALACIÓN, SUCURSAL" },
        vertical: { type: "string", enum: ["SEGUROS", "BANCA", "TELCO"] },
      },
    },
    agents: ["appointment_agent"],
  },
  {
    type: "function",
    name: "book_appointment",
    description: "Book an appointment for the customer in a specific slot.",
    parameters: {
      type: "object",
      required: ["customerId", "slotId", "serviceType"],
      properties: {
        customerId: { type: "string" },
        slotId: { type: "string" },
        serviceType: { type: "string" },
        notes: { type: "string" },
      },
    },
    agents: ["appointment_agent"],
  },
  {
    type: "function",
    name: "list_customer_appointments",
    description: "List the customer's upcoming appointments.",
    parameters: {
      type: "object",
      required: ["customerId"],
      properties: {
        customerId: { type: "string" },
      },
    },
    agents: ["appointment_agent"],
  },
  {
    type: "function",
    name: "reschedule_appointment",
    description: "Reschedule an existing appointment to a new slot.",
    parameters: {
      type: "object",
      required: ["appointmentId", "newSlotId"],
      properties: {
        appointmentId: { type: "string" },
        newSlotId: { type: "string" },
      },
    },
    agents: ["appointment_agent"],
  },
  {
    type: "function",
    name: "cancel_appointment",
    description: "Cancel an existing appointment.",
    parameters: {
      type: "object",
      required: ["appointmentId"],
      properties: {
        appointmentId: { type: "string" },
        reason: { type: "string" },
      },
    },
    agents: ["appointment_agent"],
  },
  {
    type: "function",
    name: "confirm_appointment",
    description: "Confirm an existing appointment (customer confirms they will attend).",
    parameters: {
      type: "object",
      required: ["appointmentId"],
      properties: {
        appointmentId: { type: "string" },
      },
    },
    agents: ["appointment_agent"],
  },

  // ─── Data updates ─────────────────────────────────────────────────────────
  {
    type: "function",
    name: "update_contact_data",
    description: "Update a basic contact field for the authenticated customer. Always confirm the new value with the customer before calling.",
    parameters: {
      type: "object",
      required: ["customerId", "field", "newValue"],
      properties: {
        customerId: { type: "string" },
        field: {
          type: "string",
          enum: ["phone", "email", "address"],
          description: "Which field to update",
        },
        newValue: { type: "string" },
      },
    },
    agents: ["data_update_agent"],
  },
  {
    type: "function",
    name: "update_beneficiary",
    description: "Add or update a beneficiary on the customer's insurance policy. Requires policy to exist.",
    parameters: {
      type: "object",
      required: ["customerId", "beneficiary"],
      properties: {
        customerId: { type: "string" },
        beneficiary: {
          type: "object",
          required: ["name", "relation", "percentage"],
          properties: {
            name: { type: "string" },
            relation: { type: "string", description: "E.g. Cónyuge, Hijo(a), Madre, Padre" },
            percentage: { type: "number", description: "Beneficiary percentage 1-100" },
          },
        },
      },
    },
    agents: ["data_update_agent"],
  },

  // ─── Outbound ─────────────────────────────────────────────────────────────
  {
    type: "function",
    name: "confirm_payment_reminder",
    description: "Record the customer's response to a payment reminder (will pay / already paid / needs extension).",
    parameters: {
      type: "object",
      required: ["customerId", "action"],
      properties: {
        customerId: { type: "string" },
        action: {
          type: "string",
          enum: ["will_pay", "already_paid", "needs_extension", "disputes_charge"],
        },
        notes: { type: "string" },
      },
    },
    agents: ["outbound_agent"],
  },
  {
    type: "function",
    name: "submit_nps",
    description: "Record an NPS score and optional comment from the customer.",
    parameters: {
      type: "object",
      required: ["conversationId", "score"],
      properties: {
        conversationId: { type: "string" },
        score: { type: "integer", minimum: 0, maximum: 10 },
        comment: { type: "string" },
      },
    },
    agents: ["outbound_agent"],
  },

  // ─── Shared ───────────────────────────────────────────────────────────────
  {
    type: "function",
    name: "escalate_to_human",
    description: "Escalate the conversation to a human agent when the request is beyond the AI's scope.",
    parameters: {
      type: "object",
      required: ["reason"],
      properties: {
        reason: { type: "string" },
      },
    },
    agents: ["router", "status_agent", "appointment_agent", "data_update_agent", "outbound_agent"],
  },
  {
    type: "function",
    name: "end_call",
    description: "End the conversation and record the disposition code.",
    parameters: {
      type: "object",
      required: ["dispositionCode"],
      properties: {
        dispositionCode: {
          type: "string",
          enum: ["RESUELTO", "ESCALADO", "COLGÓ", "SIN_CONTACTO", "REAGENDADO"],
        },
      },
    },
    agents: ["router", "status_agent", "appointment_agent", "data_update_agent", "outbound_agent"],
  },
];

export function getToolsForAgent(agentName: string): ToolSchema[] {
  return toolSchemas.filter((t) => t.agents.includes(agentName));
}

// Convert to OpenAI tool format
export function toOpenAITools(tools: ToolSchema[]) {
  return tools.map(({ name, description, parameters }) => ({
    type: "function" as const,
    function: { name, description, parameters },
  }));
}
