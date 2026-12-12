import fs from "fs";
import path from "path";

import { Anthropic } from "@anthropic-ai/sdk";

import { InboundLoopMessage } from "../messaging/LoopAPI";
import { allChatContexts, DEBUG_SETTING, getChatBoxId } from "../index";

interface ClaudeTextBlock {
  text: string;
  type: "text";
}

interface ClaudeToolUseBlock {
  id: string;
  input: unknown;
  name: string;
  type: "tool_use";
}

type ClaudeResponse = ClaudeTextBlock | ClaudeToolUseBlock;
export const SONNET_MODEL_TAG = "claude-3-7-sonnet-latest";
export const HAIKU_MODEL_TAG = "claude-3-5-haiku-latest";
const FRIENDLY_ASSISTANT_PROMPT =
  "You are texting a friend. Be concise and clear. Lean casual. Occasionally use abbreviations or emojis if it feels natural.";
const WITTY_ASSISTANT_PROMPT =
  "Speak in witty rhyms, poems, or famous pop lyrics. Keep it short and sweet. End with a riddle to keep the conversation going or a joke to make them laugh. (Do no give away the punchline!)";

/* Import Tool definitions */
interface Tool {
  name: string;
  description: string;
  input_schema: {
    type: "object";
    properties: {
      [key: string]: {
        type: string;
        description: string;
      };
    };
    required: string[];
  };
}

const toolsDirectory = path.join(__dirname, "../../resources/bot-power-ups");
const tools: Tool[] = fs
  .readdirSync(toolsDirectory)
  .filter((file) => file.endsWith(".json"))
  .map((file) => {
    const toolJson = JSON.parse(
      fs.readFileSync(path.join(toolsDirectory, file), "utf-8"),
    );
    return toolJson as Tool;
  });

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

/* Talk to Claude */
export async function chatWithClaude(
  userMessage: InboundLoopMessage,
  modelTag: string,
): Promise<ClaudeResponse> {
  const chatContext = allChatContexts[getChatBoxId(userMessage)];
  try {
    if (!chatContext) {
      throw new Error(
        "Chat context not found for the given user message /n" +
          userMessage +
          "/n",
      );
    }
    DEBUG_SETTING &&
      console.log(
        "Pre prompt chat context: ",
        chatContext.readAsClaudeContext(),
        "\n",
      );

    const message = await anthropic.messages.create({
      model: modelTag,
      max_tokens: 1000,
      temperature: 0.2,
      system:
        modelTag === "claude-3-7-sonnet-latest"
          ? FRIENDLY_ASSISTANT_PROMPT
          : WITTY_ASSISTANT_PROMPT,
      messages: chatContext.readAsClaudeContext(),
    });
    let botResponse: ClaudeResponse = message.content[0] as ClaudeResponse;
    return botResponse;
  } catch (error) {
    console.log("Error talking to Claude: ", error);
    return {
      text: "An error occurred when talking to Claude. Please try again later.",
      type: "text",
    };
  }
}
