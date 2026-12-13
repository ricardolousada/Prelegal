import { describe, expect, it, vi } from "vitest";
import { ChatError, GREETING, MAX_MESSAGES, parseChatResponse, sendNdaChat, type ChatMessage } from "./chat";
import { defaultFields } from "./nda";

const fields = defaultFields(new Date(2026, 11, 13));
const messages: ChatMessage[] = [GREETING, { role: "user", content: "Acme and Globex." }];
const updated = { ...fields, governingLaw: "Delaware" };

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("sendNdaChat", () => {
  it("posts the conversation and fields and returns the reply and updated fields", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse({ reply: "Which state's law?", fields: updated }),
    );

    const result = await sendNdaChat(messages, fields, fetchImpl);

    expect(result).toEqual({ reply: "Which state's law?", fields: updated });
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe("/api/chat/nda");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({ messages, fields });
  });

  it("sends only the most recent messages of a long conversation", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ reply: "Ok", fields }));
    const long: ChatMessage[] = Array.from({ length: MAX_MESSAGES + 5 }, (_, i) => ({
      role: i % 2 ? "assistant" : "user",
      content: `message ${i}`,
    }));

    await sendNdaChat(long, fields, fetchImpl);

    const sent = JSON.parse(String(fetchImpl.mock.calls[0][1]?.body)).messages;
    expect(sent).toHaveLength(MAX_MESSAGES);
    expect(sent.at(-1)).toEqual(long.at(-1));
  });

  it("shows the server's message when the AI fails or is not configured", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse({ detail: "AI chat is not configured." }, 503),
    );

    await expect(sendNdaChat(messages, fields, fetchImpl)).rejects.toThrow(
      new ChatError("AI chat is not configured."),
    );
  });

  it("falls back to a generic message for validation errors", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse({ detail: [{ msg: "Field required" }] }, 422),
    );

    await expect(sendNdaChat(messages, fields, fetchImpl)).rejects.toThrow(/could not respond/);
  });

  it("falls back to a generic message when the error body is not JSON", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(new Response("Bad Gateway", { status: 502 }));

    await expect(sendNdaChat(messages, fields, fetchImpl)).rejects.toThrow(/could not respond/);
  });

  it("reports a network failure as a ChatError", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchImpl = vi.fn<typeof fetch>().mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(sendNdaChat(messages, fields, fetchImpl)).rejects.toThrow(/Could not reach the server/);
  });
});

describe("parseChatResponse", () => {
  it("accepts a reply with complete fields", () => {
    expect(parseChatResponse({ reply: "Hi", fields })).toEqual({ reply: "Hi", fields });
  });

  it.each([
    ["no body", null],
    ["a missing reply", { fields }],
    ["missing fields", { reply: "Hi" }],
    ["an unknown term type", { reply: "Hi", fields: { ...fields, mndaTermType: "forever" } }],
    ["years as text", { reply: "Hi", fields: { ...fields, mndaTermYears: "2" } }],
    ["an incomplete party", { reply: "Hi", fields: { ...fields, party2: { name: "Jo" } } }],
  ])("rejects a response with %s", (_case, body) => {
    expect(() => parseChatResponse(body)).toThrow(ChatError);
  });
});
