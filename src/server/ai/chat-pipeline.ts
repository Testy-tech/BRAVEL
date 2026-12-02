import "server-only";

import Anthropic from "@anthropic-ai/sdk";

import { aiConfig, noSourcesReply } from "@/config/ai";
import { anthropic } from "@/lib/ai/anthropic";
import { checkCitations, stripCitationMarkers } from "@/lib/ai/citations";
import type { ChatCitation, ChatMode } from "@/lib/chat";
import { createAdminClient } from "@/lib/supabase/admin";
import { searchLegal, type LegalSearchResult } from "@/server/queries/legal-search";

/** Events streamed to the browser as newline-delimited JSON. */
export type ChatStreamEvent =
  | { type: "chat"; chatId: string; title: string }
  | { type: "status"; stage: "searching" | "writing" }
  | { type: "delta"; text: string }
  | {
      type: "done";
      message: { id: string; content: string; status: "ok" | "no_sources" | "error"; citations: ChatCitation[] };
      /** Client mode: practice area slug for the "Talk to a lawyer" handoff. */
      practiceArea?: string | null;
    }
  /** Client mode: personal details were replaced before anything was sent or stored. */
  | { type: "anonymised"; count: number }
  | { type: "error"; message: string };

export type PipelineInput = {
  chatId: string;
  userId: string;
  mode: ChatMode;
  jurisdictionId: string;
  question: string;
  /** Earlier messages in this chat, oldest first. */
  history: { role: "user" | "assistant"; content: string }[];
  systemPrompt: string;
  emit: (event: ChatStreamEvent) => void;
  /** Rewrites the finished answer before it is checked and saved (client mode: advice phrasing). */
  postCheck?: (text: string) => string;
};

export function isRelevant(p: LegalSearchResult): boolean {
  return (p.semanticSimilarity ?? 0) >= aiConfig.minSimilarity || (p.ftsRank ?? 0) >= aiConfig.minFtsRank;
}

function passageLabel(p: LegalSearchResult): string {
  const doc = p.shortTitle ?? p.title;
  return p.chunkLabel ? `${doc}, ${p.chunkLabel}` : doc;
}

export function toCitation(p: LegalSearchResult, n: number): ChatCitation {
  return {
    n,
    chunkId: p.chunkId,
    documentSlug: p.documentSlug,
    documentTitle: p.title,
    label: passageLabel(p),
    citation: p.citation,
    status: p.status,
    jurisdictionLabel: p.jurisdictionLabel,
    sourceName: p.sourceName,
    sourceUrl: p.sourceUrl,
    licence: p.licence,
    excerpt: p.content.slice(0, 1200),
  };
}

function formatPassages(passages: LegalSearchResult[]): string {
  return passages
    .map((p, i) => {
      const attrs = [
        `n="${i + 1}"`,
        `document="${p.title.replace(/"/g, "'")}"`,
        p.chunkLabel ? `label="${p.chunkLabel.replace(/"/g, "'")}"` : null,
        p.citation ? `citation="${p.citation.replace(/"/g, "'")}"` : null,
        `type="${p.docType}"`,
        `status="${p.status}"`,
        `jurisdiction="${p.jurisdictionLabel}"`,
      ]
        .filter(Boolean)
        .join(" ");
      return `<passage ${attrs}>\n${p.context ? `${p.context}\n` : ""}${p.content}\n</passage>`;
    })
    .join("\n\n");
}

/**
 * The relevance gate looks at the question on its own, so an off-topic follow-up never borrows
 * relevance from the previous question. Once it passes, a short follow-up also searches with the
 * previous question attached, to add context ("and for weekly tenants?").
 */
async function retrieve(question: string, history: PipelineInput["history"], jurisdictionId: string): Promise<LegalSearchResult[]> {
  const own = (await searchLegal({ query: question, jurisdictionId, limit: aiConfig.passages })).filter(isRelevant);
  if (own.length === 0) return [];
  const lastUser = [...history].reverse().find((m) => m.role === "user");
  if (!lastUser || question.length >= 80) return own;
  const withContext = (await searchLegal({ query: `${lastUser.content.slice(0, 300)}\n${question}`, jurisdictionId, limit: aiConfig.passages })).filter(isRelevant);
  const seen = new Set(own.map((p) => p.chunkId));
  return [...own, ...withContext.filter((p) => !seen.has(p.chunkId))].slice(0, aiConfig.passages);
}

async function saveAssistant(chatId: string, content: string, status: "ok" | "no_sources" | "error", citations: ChatCitation[]) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("chat_messages")
    .insert({ chat_id: chatId, role: "assistant", content, status, citations })
    .select("id")
    .single();
  if (error) throw new Error(`Could not save the answer: ${error.message}`);
  return data.id;
}

async function logUsage(userId: string, kind: ChatMode, calledLlm: boolean, usage?: { input: number; output: number }) {
  const admin = createAdminClient();
  await admin.from("ai_usage").insert({
    user_id: userId,
    kind,
    called_llm: calledLlm,
    input_tokens: usage?.input ?? 0,
    output_tokens: usage?.output ?? 0,
  });
}

/**
 * Retrieval → relevance gate → Claude (streamed) → citation check → save.
 * Claude is never called when no retrieved passage is relevant.
 */
export async function runChatTurn(input: PipelineInput): Promise<void> {
  const { chatId, userId, mode, jurisdictionId, question, history, systemPrompt, emit, postCheck } = input;

  emit({ type: "status", stage: "searching" });
  const passages = await retrieve(question, history, jurisdictionId);

  if (passages.length === 0) {
    await logUsage(userId, mode, false);
    const id = await saveAssistant(chatId, noSourcesReply, "no_sources", []);
    emit({ type: "done", message: { id, content: noSourcesReply, status: "no_sources", citations: [] } });
    return;
  }

  emit({ type: "status", stage: "writing" });
  const messages: Anthropic.Beta.BetaMessageParam[] = [
    ...history.slice(-aiConfig.historyTurns).map((m) => ({
      role: m.role,
      content: m.role === "assistant" ? stripCitationMarkers(m.content) : m.content,
    })),
    {
      role: "user",
      content: `<passages>\n${formatPassages(passages)}\n</passages>\n\n<question>\n${question}\n</question>`,
    },
  ];

  let final: Anthropic.Beta.BetaMessage;
  try {
    const stream = anthropic().beta.messages.stream({
      model: aiConfig.model,
      max_tokens: aiConfig.maxTokens,
      output_config: { effort: aiConfig.effort },
      // On a safety decline, the API retries on a fallback model it picks by category.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: [{ type: "text", text: systemPrompt, cache_control: { type: "ephemeral" } }],
      messages,
    });
    stream.on("text", (text) => emit({ type: "delta", text }));
    final = await stream.finalMessage();
  } catch (error) {
    await logUsage(userId, mode, true);
    const status = error instanceof Anthropic.APIError ? error.status : undefined;
    console.error("[chat] Claude request failed", status, error instanceof Error ? error.message : error);
    const message =
      error instanceof Anthropic.RateLimitError || status === 529
        ? "The AI service is busy right now. Please try again in a minute."
        : "Something went wrong while writing the answer. Please try again.";
    const id = await saveAssistant(chatId, message, "error", []);
    emit({ type: "done", message: { id, content: message, status: "error", citations: [] } });
    return;
  }

  await logUsage(userId, mode, true, { input: final.usage.input_tokens + (final.usage.cache_read_input_tokens ?? 0), output: final.usage.output_tokens });

  if (final.stop_reason === "refusal") {
    const message = "I can't help with this question. Please rephrase it, or check the sources directly.";
    const id = await saveAssistant(chatId, message, "error", []);
    emit({ type: "done", message: { id, content: message, status: "error", citations: [] } });
    return;
  }

  const raw = final.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
    .map((b) => b.text)
    .join("")
    .trim();
  const checked = checkCitations(postCheck ? postCheck(raw) : raw, passages.length);
  if (checked.removed.length > 0) console.warn("[chat] removed invalid citations", checked.removed);

  // An answer that cites nothing cannot be traced to the law, so it is not shown.
  if (checked.used.length === 0) {
    const id = await saveAssistant(chatId, noSourcesReply, "no_sources", []);
    emit({ type: "done", message: { id, content: noSourcesReply, status: "no_sources", citations: [] } });
    return;
  }

  const citations = checked.used.map((n) => toCitation(passages[n - 1], n));
  const id = await saveAssistant(chatId, checked.text, "ok", citations);
  emit({ type: "done", message: { id, content: checked.text, status: "ok", citations } });
}
