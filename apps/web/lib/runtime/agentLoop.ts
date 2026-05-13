// Channel-agnostic agent loop for text mode.
// Voice mode is handled directly via OpenAI Realtime API in the browser;
// the server only issues ephemeral tokens and executes tool calls via /api/tools/[name].

import OpenAI from "openai";
import { getToolsForAgent, toOpenAITools } from "@/lib/tools/schemas";
import { dispatchTool, ToolContext } from "@/lib/tools/dispatcher";
import { prisma } from "@/lib/db/prisma";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

type Message = OpenAI.Chat.ChatCompletionMessageParam;

type FunctionToolCall = {
  id: string;
  type: "function";
  function: { name: string; arguments: string };
};

export async function runAgentTurn(params: {
  agentName: string;
  systemPrompt: string;
  messages: Message[];
  ctx: ToolContext;
  onToken?: (token: string) => void;
}): Promise<{ reply: string; messages: Message[] }> {
  const { agentName, systemPrompt, messages, ctx, onToken } = params;

  const tools = toOpenAITools(getToolsForAgent(agentName));
  const allMessages: Message[] = [{ role: "system", content: systemPrompt }, ...messages];

  let continueLoop = true;
  let finalReply = "";
  let currentMessages = [...allMessages];

  while (continueLoop) {
    const stream = await openai.chat.completions.create({
      model: process.env.OPENAI_TEXT_MODEL ?? "gpt-5.4",
      messages: currentMessages,
      tools: tools.length > 0 ? tools : undefined,
      tool_choice: tools.length > 0 ? "auto" : undefined,
      stream: true,
    });

    let assistantContent = "";
    const toolCalls: FunctionToolCall[] = [];
    let finishReason: string | null = null;

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta;
      finishReason = chunk.choices[0]?.finish_reason ?? finishReason;

      if (delta?.content) {
        assistantContent += delta.content;
        onToken?.(delta.content);
      }

      if (delta?.tool_calls) {
        for (const tc of delta.tool_calls) {
          if (tc.index !== undefined) {
            if (!toolCalls[tc.index]) {
              toolCalls[tc.index] = {
                id: tc.id ?? "",
                type: "function",
                function: { name: tc.function?.name ?? "", arguments: "" },
              };
            }
            if (tc.function?.arguments) toolCalls[tc.index].function.arguments += tc.function.arguments;
            if (tc.id) toolCalls[tc.index].id = tc.id;
            if (tc.function?.name) toolCalls[tc.index].function.name = tc.function.name;
          }
        }
      }
    }

    const assistantMsg: Message = {
      role: "assistant",
      content: assistantContent || null,
      tool_calls: toolCalls.length > 0 ? (toolCalls as OpenAI.Chat.ChatCompletionMessageToolCall[]) : undefined,
    };
    currentMessages = [...currentMessages, assistantMsg];

    if (finishReason === "tool_calls" && toolCalls.length > 0) {
      const toolResults: Message[] = await Promise.all(
        toolCalls.map(async (tc) => {
          const args = JSON.parse(tc.function.arguments || "{}");
          const result = await dispatchTool(tc.function.name, args, ctx);
          return {
            role: "tool" as const,
            tool_call_id: tc.id,
            content: JSON.stringify(result),
          };
        })
      );
      currentMessages = [...currentMessages, ...toolResults];
    } else {
      finalReply = assistantContent;
      continueLoop = false;
    }
  }

  // Persist assistant turn
  await prisma.conversationTurn.create({
    data: {
      conversationId: ctx.conversationId,
      role: "ASSISTANT",
      content: finalReply,
    },
  });

  // Return only the non-system messages for the client to continue the thread
  const updatedMessages = currentMessages.slice(1); // remove system prompt
  return { reply: finalReply, messages: updatedMessages };
}
