import type { Enums } from "@/types/database";

export type ChatMode = Enums<"chat_mode">;
export type ChatMessageStatus = Enums<"chat_message_status">;

/** One verified citation stored with an answer. Excerpt is a copy of the passage for the panel. */
export type ChatCitation = {
  n: number;
  chunkId: string;
  documentSlug: string;
  documentTitle: string;
  label: string;
  citation: string | null;
  status: string;
  jurisdictionLabel: string;
  sourceName: string;
  sourceUrl: string | null;
  licence: string;
  excerpt: string;
};

export type ChatMessageView = {
  id: string;
  role: "user" | "assistant";
  content: string;
  status: ChatMessageStatus;
  citations: ChatCitation[];
  createdAt: string;
};

/** Reads stored citations defensively (jsonb from the database). */
export function parseCitations(value: unknown): ChatCitation[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (c): c is ChatCitation =>
      typeof c === "object" && c !== null && typeof (c as ChatCitation).n === "number" && typeof (c as ChatCitation).chunkId === "string",
  );
}

/** A chat title from the first question. */
export function titleFromQuestion(question: string): string {
  const oneLine = question.replace(/\s+/g, " ").trim();
  return oneLine.length <= 70 ? oneLine : `${oneLine.slice(0, 67).trimEnd()}…`;
}
