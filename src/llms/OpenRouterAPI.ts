import OpenAI from "openai";

import { InboundLoopMessage } from "../messaging/LoopAPI";
import { allChatContexts, DEBUG_SETTING, getChatBoxId } from "../index";

const PUBLIC_BASE_URL = process.env.PUBLIC_BASE_URL ?? "https://example.com";

const openai = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPEN_ROUTER_KEY,
  defaultHeaders: {
    "HTTP-Referer": PUBLIC_BASE_URL,
    "X-Title": "Austerity",
  },
});

export async function chatWithRogueRose(
  userMessage: InboundLoopMessage,
): Promise<string> {
  const chatContext = allChatContexts[getChatBoxId(userMessage)];
  if (!chatContext) {
    throw new Error(
      "Chat context not found for the given user message /n" +
        userMessage +
        "/n",
    );
  }

  const openRouterContext = chatContext.readAsOpenRouterContext();
  DEBUG_SETTING &&
    console.log("Pre prompt chat context: ", openRouterContext, "\n");

  const completion = await openai.chat.completions.create({
    model: "sophosympatheia/rogue-rose-103b-v0.2:free",
    messages: openRouterContext,
  });

  const response = completion.choices[0]?.message.content;
  return response ? response : "No response from Rogue Rose";
}
