import { InboundLoopMessage, pushLatestMessage, sendMessage } from "../messaging/LoopAPI";
import { DEBUG_SETTING, getChatBoxId, allChatContexts } from "../index";
import { USER_ROLE } from "../messaging/LoopAPI";
import { models } from "../handlers/ModelHandlers";

const PUBLIC_BASE_URL = process.env.PUBLIC_BASE_URL ?? "https://example.com";

export const commands = {
  initGroupChat: {
    match: (userMessage: InboundLoopMessage) => {
      return userMessage.alert_type === "group_created";
    },
    reply: (userMessage: InboundLoopMessage) => {
      sendMessage(
        "Hey all, chatbot here👋 Text 'help' for more commands.",
        userMessage,
        null,
      );
    },
  },
  initSingleChat: {
    match: (userMessage: InboundLoopMessage) => {
      return userMessage.alert_type === "conversation_inited";
    },
    reply: (userMessage: InboundLoopMessage) => {
      sendMessage(
        "Hey, chatbot here👋 Text 'help' for more commands.",
        userMessage,
        null,
      );
    },
  },
  emptyText: {
    match: (userMessage: InboundLoopMessage) => {
      return !userMessage.text || userMessage.text.length < 1;
    },
    reply: (userMessage: InboundLoopMessage) => {
      sendMessage("I see an empty text", userMessage, null);
    },
  },
  tooLong: {
    match: (userMessage: InboundLoopMessage) => {
      return (
        userMessage.text.length > 1000 &&
        userMessage.alert_type === "message_inbound"
      );
    },
    reply: (userMessage: InboundLoopMessage) => {
      sendMessage("Keep your texts under 1000 characters.", userMessage, null);
    },
  },
  helpCommand: {
    match: (userMessage: InboundLoopMessage) => {
      return userMessage.text.toLowerCase().trim() === "help";
    },
    reply: (userMessage: InboundLoopMessage) => {
      sendMessage(
        "Latest: " +
          "\n- Rogue Rose is in model list" +
          "\n- Sonnet is now on 3.7" +
          "\n- Multi model responses are signed for transparent identity\n\n" +
          "Default model is sonnet but you can tag a model with @<model-name> anywhere in your text to select which model(s) to respond.\n\n" +
          "Supported models: @sonnet, @haiku, @rogue\n\n" +
          "Commands: 'clear', 'help'\n\n" +
          "Start your text with '!' to use the default model: sonnet",
        userMessage,
        null,
      );
    },
  },
  clearCommand: {
    match: (userMessage: InboundLoopMessage) => {
      return userMessage.text.toLowerCase().trim() === "clear";
    },
    reply: (userMessage: InboundLoopMessage) => {
      allChatContexts[getChatBoxId(userMessage)]?.clear();
      sendMessage("Chat context cleared.", userMessage, null);

      if (DEBUG_SETTING) {
        let context =
          allChatContexts[getChatBoxId(userMessage)]?.readAsClaudeContext();
        console.log("Chat context cleared, it is now: ", context);
      }
    },
  },
  contactCommand: {
    match: (userMessage: InboundLoopMessage) => {
      return userMessage.text.toLowerCase() === "contact card";
    },
    reply: (userMessage: InboundLoopMessage) => {
      sendMessage(
        "here is my contact card.",
        userMessage,
        null,
        false,
        `${PUBLIC_BASE_URL}/vcard/`,
      );
    },
  },
  defaultModel: {
    match: (userMessage: InboundLoopMessage) => {
      return (
        userMessage.text.startsWith("!") &&
        userMessage.alert_type === "message_inbound"
      );
    },
    reply: async (userMessage: InboundLoopMessage) => {
      userMessage.text = userMessage.text.slice(1).trim();
      if (userMessage.text.length < 1) {
        DEBUG_SETTING &&
          console.log("Empty text after sanitizing default command '!'");
        return;
      }
      pushLatestMessage(userMessage, USER_ROLE, null);
      models.sonnet.reply(userMessage, false);
    },
  },
};
