import type { NdaFields, Party } from "./nda";

export type ChatMessage = { role: "user" | "assistant"; content: string };

export type ChatTurnResult = { reply: string; fields: NdaFields };

export const GREETING: ChatMessage = {
  role: "assistant",
  content:
    "Hi! I'll help you draft a Mutual Non-Disclosure Agreement. To start, who are the two parties, and what is the purpose of sharing confidential information?",
};

/** Mirror the backend's MAX_MESSAGE_LENGTH and MAX_MESSAGES. */
export const MAX_MESSAGE_LENGTH = 4000;
export const MAX_MESSAGES = 50;

/** Empty in the container (same origin); set it when the dev server runs apart from the API. */
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

const GENERIC_ERROR = "The assistant could not respond. Please try again.";

/** A failure the user can read: the message is safe to show in the chat. */
export class ChatError extends Error {}

/**
 * Sends the conversation and current fields for one chat turn. Resolves with the assistant's
 * reply and the updated fields; rejects with a ChatError on any failure.
 */
export async function sendNdaChat(
  messages: ChatMessage[],
  fields: NdaFields,
  fetchImpl: typeof fetch = fetch,
): Promise<ChatTurnResult> {
  let response: Response;
  try {
    response = await fetchImpl(`${API_BASE_URL}/api/chat/nda`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // The fields already hold everything agreed so far, so older turns can be dropped.
      body: JSON.stringify({ messages: messages.slice(-MAX_MESSAGES), fields }),
    });
  } catch (error) {
    console.error(error);
    throw new ChatError("Could not reach the server. Check your connection and try again.");
  }

  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new ChatError(errorDetail(body) ?? GENERIC_ERROR);
  return parseChatResponse(body);
}

/** FastAPI puts a readable message in `detail` for 502/503; validation errors (422) use a list. */
function errorDetail(body: unknown): string | null {
  if (isRecord(body) && typeof body.detail === "string") return body.detail;
  return null;
}

export function parseChatResponse(body: unknown): ChatTurnResult {
  if (!isRecord(body) || typeof body.reply !== "string" || !isNdaFields(body.fields)) {
    throw new ChatError(GENERIC_ERROR);
  }
  return { reply: body.reply, fields: body.fields };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const STRING_FIELDS = ["purpose", "effectiveDate", "governingLaw", "jurisdiction", "modifications"] as const;
const PARTY_KEYS: (keyof Party)[] = ["name", "title", "company", "noticeAddress"];

function isParty(value: unknown): value is Party {
  return isRecord(value) && PARTY_KEYS.every((key) => typeof value[key] === "string");
}

function isNdaFields(value: unknown): value is NdaFields {
  return (
    isRecord(value) &&
    STRING_FIELDS.every((key) => typeof value[key] === "string") &&
    (value.mndaTermType === "expires" || value.mndaTermType === "untilTerminated") &&
    typeof value.mndaTermYears === "number" &&
    (value.confidentialityType === "years" || value.confidentialityType === "perpetual") &&
    typeof value.confidentialityYears === "number" &&
    isParty(value.party1) &&
    isParty(value.party2)
  );
}
