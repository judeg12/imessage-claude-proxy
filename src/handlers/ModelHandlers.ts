import {
  chatWithClaude,
  HAIKU_MODEL_TAG,
  SONNET_MODEL_TAG,
} from "../llms/ClaudeAPI";
import { chatWithRogueRose } from "../llms/OpenRouterAPI";

import { InboundLoopMessage, sendMessage } from "../messaging/LoopAPI";
import { DEBUG_SETTING } from "../index";

const SONNET_CALL_TAG = "@sonnet";
const SONNET_AUTHOR_NAME = "sonnet: ";
const HAIKU_CALL_TAG = "@haiku";
const HAIKU_AUTHOR_NAME = "haiku: ";
const ROGUE_CALL_TAG = "@rogue";
const ROGUE_AUTHOR_NAME = "rogue: ";

const models = {
  sonnet: {
    match: (message: InboundLoopMessage) => {
      return message.text.includes(SONNET_CALL_TAG);
    },
    reply: async (
      userMessage: InboundLoopMessage,
      multiModelResponse: boolean,
    ) => {
      DEBUG_SETTING && console.log(SONNET_CALL_TAG, "handler");
      const claudeReply = await chatWithClaude(userMessage, SONNET_MODEL_TAG);
      if (claudeReply.type === "text") {
        const signature = multiModelResponse ? "\n-sonnet" : "";
        sendMessage(
          claudeReply.text + signature,
          userMessage,
          SONNET_AUTHOR_NAME,
          true,
        );
      }
    },
  },
  haiku: {
    match: (message: InboundLoopMessage) => {
      return message.text.includes(HAIKU_CALL_TAG);
    },
    reply: async (
      userMessage: InboundLoopMessage,
      multiModelResponse: boolean,
    ) => {
      DEBUG_SETTING && console.log(HAIKU_CALL_TAG, "handler");
      const claudeReply = await chatWithClaude(userMessage, HAIKU_MODEL_TAG);
      if (claudeReply.type === "text") {
        const signature = multiModelResponse ? "\n-haiku" : "";
        sendMessage(
          claudeReply.text + signature,
          userMessage,
          HAIKU_AUTHOR_NAME,
          true,
        );
      }
    },
  },
  rogue: {
    match: (message: InboundLoopMessage) => {
      return message.text.includes(ROGUE_CALL_TAG);
    },
    reply: async (
      userMessage: InboundLoopMessage,
      multiModelResponse: boolean,
    ) => {
      DEBUG_SETTING && console.log(ROGUE_CALL_TAG, "handler");
      const signature = multiModelResponse ? "\n-rogue" : "";
      const rogueReply = await chatWithRogueRose(userMessage);
      sendMessage(rogueReply + signature, userMessage, ROGUE_AUTHOR_NAME, true);
    },
  },
};

export { SONNET_CALL_TAG, HAIKU_CALL_TAG, ROGUE_CALL_TAG, models };
