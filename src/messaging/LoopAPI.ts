import axios from "axios";
import { RewritableContext } from "../cache/RewritableContext";
import { getChatBoxId } from "../index";
import { allChatContexts } from "../index";
import {
  HAIKU_CALL_TAG,
  ROGUE_CALL_TAG,
  SONNET_CALL_TAG,
} from "../handlers/ModelHandlers";

const LOOP_TYPING: LoopResponseStatus = {
  typing: 2,
  read: true,
};

const LOOP_READ: LoopResponseStatus = {
  typing: 0,
  read: true,
};

const AUSTERITY_BOT = "austerity@ai.imsg.bot";

const LOOP_AUTHORIZATION = process.env.LOOP_AUTHORIZATION;
const LOOP_SECRET_KEY = process.env.LOOP_SECRET_KEY;
const LOOP_API = "https://server.loopmessage.com/api/v1/message/send/";

const USER_ROLE = "user";
const ASSISTANT_ROLE = "assistant";
type ChatContextRole = "user" | "assistant";

function sendMessage(
  botReply: string,
  userMessage: InboundLoopMessage,
  author: string | null,
  persistMessage: boolean = false,
  mediaUrl?: string,
) {
  const chatBoxId = userMessage.group?.group_id ?? userMessage.recipient;
  const assistantMessage: OutboundLoopMessage = {
    text: botReply,
    recipient: chatBoxId,
    sender_name: userMessage.sender_name ?? AUSTERITY_BOT,
    reply_to_id: userMessage.message_id,
  };
  mediaUrl && (assistantMessage.media_url = mediaUrl);
  sendAndPersistLoopMessage(assistantMessage, persistMessage, author);
}

function sendAndPersistLoopMessage(
  assistantMessage: OutboundLoopMessage,
  persistMessage: boolean,
  authorName: string | null,
) {
  axios
    .post(LOOP_API, assistantMessage, {
      headers: {
        Authorization: LOOP_AUTHORIZATION ?? "No auth found",
        "Loop-Secret-Key": LOOP_SECRET_KEY ?? "No secret found",
        "Content-Type": "application/json",
      },
    })
    .catch((error) => {
      console.error("Error sending message to server:", error);
    });
  if (persistMessage)
    pushLatestMessage(assistantMessage, ASSISTANT_ROLE, authorName);
}

function pushLatestMessage(
  message: InboundLoopMessage | OutboundLoopMessage,
  chatContextRole: ChatContextRole,
  authorName: string | null,
) {
  let chatBoxId: string = getChatBoxId(message);

  !allChatContexts[chatBoxId] &&
    (allChatContexts[chatBoxId] = new RewritableContext(10));

  let msgForContext: string = stripTags(message.text);
  if (authorName) msgForContext = authorName + msgForContext;
  allChatContexts[chatBoxId]?.push(msgForContext, chatContextRole);
}

function stripTags(message: string): string {
  return message
    .replace(SONNET_CALL_TAG, "")
    .replace(HAIKU_CALL_TAG, "")
    .replace(ROGUE_CALL_TAG, "")
    .trim();
}

interface LoopResponseStatus {
  typing: number;
  read: boolean;
}

interface InboundLoopMessage {
  text: string;
  alert_type: string;
  message_type: string;
  recipient: string;
  sender_name?: string;
  message_id?: string;
  webhook_id?: string;
  group?: {
    group_id: string;
    name: string;
    participants: string[];
  };
  delivery_type?: string;
  language?: {
    code: string;
    name: string;
  };
  thread_id?: string;
}

interface OutboundLoopMessage {
  text: string;
  recipient: string;
  sender_name: string;
  reply_to_id?: string;
  media_url?: string;
}

export {
  LOOP_TYPING,
  LOOP_READ,
  USER_ROLE,
  sendMessage,
  pushLatestMessage,
  InboundLoopMessage,
  LoopResponseStatus,
  OutboundLoopMessage,
};
