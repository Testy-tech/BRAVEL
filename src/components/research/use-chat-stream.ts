"use client";

import { useCallback, useState } from "react";

import type { ChatMessageView } from "@/lib/chat";

export type StreamedMessage = ChatMessageView & {
  /** Client mode: practice area slug guessed for the "Talk to a lawyer" handoff. */
  practiceArea?: string | null;
  /** Client mode: personal details were removed from this question before sending. */
  anonymised?: number;
};

type StreamEvent =
  | { type: "chat"; chatId: string; title: string }
  | { type: "status"; stage: "searching" | "writing" }
  | { type: "delta"; text: string }
  | { type: "anonymised"; count: number }
  | { type: "done"; message: Omit<ChatMessageView, "role" | "createdAt">; practiceArea?: string | null }
  | { type: "error"; message: string };

type Options = {
  initialChatId: string | null;
  initialMessages: ChatMessageView[];
  jurisdictionId: string | null;
  /** Called once when the server creates the chat for the first question. */
  onChatCreated?: (chatId: string, title: string) => void;
};

/** Sends a question to /api/chat and reads the newline-delimited JSON stream back. */
export function useChatStream({ initialChatId, initialMessages, jurisdictionId, onChatCreated }: Options) {
  const [chatId, setChatId] = useState(initialChatId);
  const [messages, setMessages] = useState<StreamedMessage[]>(initialMessages);
  const [streaming, setStreaming] = useState<{ text: string; stage: "searching" | "writing" } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const ask = useCallback(
    async (question: string): Promise<boolean> => {
      const q = question.trim();
      if (q.length < 3 || streaming || !jurisdictionId) return false;
      setError(null);
      const tempId = `local-${Date.now()}`;
      setMessages((prev) => [...prev, { id: tempId, role: "user", content: q, status: "ok", citations: [], createdAt: new Date().toISOString() }]);
      setStreaming({ text: "", stage: "searching" });
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chatId: chatId ?? undefined, jurisdictionId, question: q }),
        });
        if (!res.ok || !res.body) {
          const body = (await res.json().catch(() => null)) as { error?: string } | null;
          throw new Error(body?.error ?? "Something went wrong. Please try again.");
        }
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            if (!line.trim()) continue;
            const event = JSON.parse(line) as StreamEvent;
            if (event.type === "chat") {
              setChatId(event.chatId);
              onChatCreated?.(event.chatId, event.title);
            } else if (event.type === "status") {
              setStreaming((s) => (s ? { ...s, stage: event.stage } : s));
            } else if (event.type === "delta") {
              setStreaming((s) => (s ? { ...s, text: s.text + event.text } : s));
            } else if (event.type === "anonymised") {
              setMessages((prev) => prev.map((m) => (m.id === tempId ? { ...m, anonymised: event.count } : m)));
            } else if (event.type === "done") {
              setMessages((prev) => [
                ...prev,
                { ...event.message, role: "assistant", createdAt: new Date().toISOString(), practiceArea: event.practiceArea },
              ]);
            } else if (event.type === "error") {
              setError(event.message);
            }
          }
        }
        return true;
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
        setMessages((prev) => prev.filter((m) => m.id !== tempId));
        return false;
      } finally {
        setStreaming(null);
      }
    },
    [chatId, jurisdictionId, onChatCreated, streaming],
  );

  return { chatId, messages, streaming, error, ask };
}
