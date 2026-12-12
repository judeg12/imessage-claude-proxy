import "dotenv/config";
import crypto from "crypto";
import express from "express";
import bodyParser from "body-parser";
import vCard from "vcards-js";

import { RewritableContext } from "./cache/RewritableContext";
import { commands } from "./handlers/CommandHandlers";
import { models } from "./handlers/ModelHandlers";

import {
  InboundLoopMessage,
  OutboundLoopMessage,
  LOOP_READ,
  pushLatestMessage,
  USER_ROLE,
} from "./messaging/LoopAPI";

export const allChatContexts: { [key: string]: RewritableContext } = {};

const app = express();
const port = process.env.PORT || 3000;
export const DEBUG_SETTING = process.env.DEBUG === "true";

const WEBHOOK_API_KEY = process.env.WEBHOOK_API_KEY;
const PUBLIC_BASE_URL = process.env.PUBLIC_BASE_URL ?? "https://example.com";

const OK = 200;
const UNAUTHORIZED = 401;

app.use(bodyParser.json());

type ExpressRequest = express.Request;
type ExpressResponse = express.Response;

/**
 * Accepts the key from `x-api-key` or an `Authorization: Bearer` header.
 * Fails closed when WEBHOOK_API_KEY is not configured.
 */
function isAuthorizedWebhookRequest(request: ExpressRequest): boolean {
  if (!WEBHOOK_API_KEY) return false;

  const apiKeyHeader = request.get("x-api-key");
  const authorization = request.get("authorization");
  const bearerKey = authorization?.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length)
    : undefined;
  const providedKey = apiKeyHeader ?? bearerKey ?? "";

  const provided = Buffer.from(providedKey);
  const expected = Buffer.from(WEBHOOK_API_KEY);

  return (
    provided.length === expected.length &&
    crypto.timingSafeEqual(provided, expected)
  );
}

app.post("/", (request: ExpressRequest, response: ExpressResponse) => {
  if (!isAuthorizedWebhookRequest(request)) {
    response.status(UNAUTHORIZED).send("Unauthorized");
    return;
  }

  const userMessage = request.body as InboundLoopMessage;
  response.status(OK).send(LOOP_READ);

  if (
    routeToCommandHandler(userMessage) === false &&
    userMessage.alert_type === "message_inbound"
  ) {
    routeToModelHandler(userMessage);
  }
});

app.get("/vcard/", (request: ExpressRequest, response: ExpressResponse) => {
  let botContact = vCard();
  botContact.version = "2.1";
  botContact.firstName = "Austerity";
  botContact.lastName = "Bot";
  botContact.email = "austerity@ai.imsg.bot";
  botContact.url = PUBLIC_BASE_URL;
  response
    .type("text/vcard; name='austerityContact.vcf'")
    .send(botContact);
});

/**
 * Routes to the first matching command handler
 * @returns wether the message was routed to a command handler
 */
function routeToCommandHandler(userMessage: InboundLoopMessage): boolean {
  const matchedHandler = Object.values(commands).find((command) =>
    command.match(userMessage),
  );
  if (matchedHandler) {
    matchedHandler.reply(userMessage);
    return true;
  }
  return false;
}

/*
 * Routes to @tagged models. When no models are tagged, the default command '!' maps to sonnet.
 */
export function routeToModelHandler(userMessage: InboundLoopMessage) {
  pushLatestMessage(userMessage, USER_ROLE, null);
  const matchedModels = Object.values(models).filter((model) =>
    model.match(userMessage),
  );
  const multiModelResponse: boolean = matchedModels.length > 1;
  matchedModels.forEach((model) =>
    model.reply(userMessage, multiModelResponse),
  );
}

export function getChatBoxId(
  message: InboundLoopMessage | OutboundLoopMessage,
): string {
  return "group" in message ? message.group?.group_id! : message.recipient;
}

if (!WEBHOOK_API_KEY) {
  console.warn(
    "WEBHOOK_API_KEY is not set. All webhook requests will be rejected.",
  );
}

app.listen(port, () => {
  DEBUG_SETTING && console.log(`Server is running on port ${port}`);
});
