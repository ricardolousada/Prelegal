"use client";

import { useEffect, useRef, useState, type FormEvent, type JSX, type KeyboardEvent } from "react";
import { ChatError, GREETING, MAX_MESSAGE_LENGTH, sendNdaChat, type ChatMessage } from "@/lib/chat";
import type { NdaFields } from "@/lib/nda";
import { inputClass } from "@/lib/styles";

export function ChatPanel({ fields, onFieldsChange }: {
  fields: NdaFields;
  onFieldsChange: (fields: NdaFields) => void;
}): JSX.Element {
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING]);
  const [draft, setDraft] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages, isSending]);

  async function send(): Promise<void> {
    const text = draft.trim();
    if (!text || isSending) return;
    const previous = messages;
    const conversation: ChatMessage[] = [...messages, { role: "user", content: text }];
    setMessages(conversation);
    setDraft("");
    setError(null);
    setIsSending(true);
    try {
      const result = await sendNdaChat(conversation, fields);
      setMessages([...conversation, { role: "assistant", content: result.reply }]);
      onFieldsChange(result.fields);
    } catch (caught) {
      if (!(caught instanceof ChatError)) throw caught;
      // Put the message back in the box so the user can resend it as is.
      setMessages(previous);
      setDraft(text);
      setError(caught.message);
    } finally {
      setIsSending(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    void send();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>): void {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void send();
    }
  }

  return (
    <section aria-label="Chat with the assistant" className="space-y-3">
      <div
        ref={logRef}
        role="log"
        aria-live="polite"
        className="max-h-[45vh] min-h-32 space-y-3 overflow-y-auto rounded-md bg-white p-4 ring-1 ring-zinc-200 lg:max-h-[40vh]"
      >
        {messages.map((message, i) => (
          <ChatBubble key={i} message={message} />
        ))}
        {isSending && (
          <p role="status" className="text-sm text-[#888888]">
            The assistant is thinking...
          </p>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-2">
        <textarea
          aria-label="Message"
          rows={3}
          value={draft}
          maxLength={MAX_MESSAGE_LENGTH}
          placeholder="Type your answer. Press Enter to send, Shift+Enter for a new line."
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          className={inputClass}
        />
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={isSending || !draft.trim()}
          className="rounded-md bg-[#753991] px-4 py-2 text-sm font-semibold text-white hover:bg-[#5f2e76] disabled:opacity-60"
        >
          Send
        </button>
      </form>
    </section>
  );
}

function ChatBubble({ message }: { message: ChatMessage }): JSX.Element {
  const isUser = message.role === "user";
  return (
    <div className={isUser ? "flex justify-end" : "flex justify-start"}>
      <p
        className={`max-w-[85%] whitespace-pre-wrap rounded-lg px-3 py-2 text-sm ${
          isUser ? "bg-[#209dd7] text-white" : "bg-zinc-100 text-zinc-900"
        }`}
      >
        <span className="sr-only">{isUser ? "You: " : "Assistant: "}</span>
        {message.content}
      </p>
    </div>
  );
}
