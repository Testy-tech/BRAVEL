"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";

import { JurisdictionBadge } from "@/components/jurisdiction/jurisdiction-badge";
import { SourceCredit } from "@/components/legal/source-credit";
import { ArrowRightIcon, ArrowUpIcon } from "@/components/marketing/icons";
import { AnswerText } from "@/components/research/answer-text";
import { useChatStream, type StreamedMessage } from "@/components/research/use-chat-stream";
import { aiDisclaimer, noAnswerDisclaimer, noSourcesReply } from "@/config/ai";
import { guessPracticeArea } from "@/lib/ai/practice-area-guess";
import { routes } from "@/config/site";
import type { ChatMessageView } from "@/lib/chat";
import { cn } from "@/lib/utils";

type AskWorkspaceProps = {
  chat: { id: string; jurisdictionId: string; jurisdictionLabel: string | null; messages: ChatMessageView[] } | null;
  newChat: { jurisdictionId: string | null; jurisdictionLabel: string | null };
  initialQuestion: string | null;
  usage: { used: number; limit: number };
  recent: { id: string; title: string }[];
  suggestions: string[];
};

const stageLabel = { searching: "Looking through the law", writing: "Writing an answer" } as const;

function handoffHref(chatId: string | null, jurisdictionId: string | null, practiceArea: string | null | undefined): string {
  const params = new URLSearchParams();
  if (practiceArea) params.set("area", practiceArea);
  if (jurisdictionId) params.set("jurisdiction", jurisdictionId);
  if (chatId) params.set("chat", chatId);
  return `${routes.newRequest}?${params.toString()}`;
}

/** Plain-language Q&A for clients. Every answer offers a handoff to a lawyer. */
export function AskWorkspace({ chat, newChat, initialQuestion, usage, recent, suggestions }: AskWorkspaceProps) {
  const [draft, setDraft] = useState("");
  const [used, setUsed] = useState(usage.used);
  const [active, setActive] = useState<{ messageId: string; n: number } | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const autoAsked = useRef(false);
  const jurisdictionId = chat?.jurisdictionId ?? newChat.jurisdictionId;
  const jurisdictionLabel = chat?.jurisdictionLabel ?? newChat.jurisdictionLabel;
  const limitReached = used >= usage.limit;

  const onChatCreated = useCallback((id: string) => window.history.replaceState(null, "", `${routes.ask}/${id}`), []);
  const { chatId, messages, streaming, error, ask: send } = useChatStream({
    initialChatId: chat?.id ?? null,
    initialMessages: chat?.messages ?? [],
    jurisdictionId,
    onChatCreated,
  });

  const ask = useCallback(
    async (q: string) => {
      setDraft("");
      const sent = await send(q);
      if (sent) setUsed((u) => u + 1);
      else setDraft(q);
    },
    [send],
  );

  useEffect(() => {
    if (initialQuestion && !autoAsked.current && !chat) {
      autoAsked.current = true;
      window.history.replaceState(null, "", routes.ask);
      void ask(initialQuestion);
    }
  }, [initialQuestion, chat, ask]);

  useEffect(() => {
    if (messages.length || streaming) bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, streaming?.text, streaming]);

  function cite(messageId: string, n: number) {
    setActive({ messageId, n });
    requestAnimationFrame(() => {
      const el = document.getElementById(`ask-source-${messageId}-${n}`);
      el?.focus();
      el?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-10">
      <header className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="eyebrow max-md:border max-md:border-ink/20 max-md:px-1.5 max-md:py-0.5">Ask · General information</p>
          <JurisdictionBadge label={jurisdictionLabel} static={Boolean(chat)} />
        </div>
        {messages.length === 0 && !streaming ? (
          <>
            <h1 className="text-[clamp(2.25rem,5vw,3.5rem)] leading-[1] tracking-[-0.045em] text-ink">Ask a legal question in your own words.</h1>
            <p className="max-w-xl text-lg text-ink/70">
              We explain what the law says, from the statutes and judgments themselves. It&apos;s general information, not advice on your case. A verified lawyer can help with that.
            </p>
          </>
        ) : (
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-2xl tracking-[-0.03em] text-ink">Your questions</h1>
            <Link href={routes.ask} className="text-sm text-ink/70 underline-offset-4 hover:text-ink hover:underline">
              Ask something new
            </Link>
          </div>
        )}
      </header>

      <div role="log" aria-live="polite" aria-busy={Boolean(streaming)} className="flex flex-col gap-10">
        {messages.map((m) => (m.role === "user" ? <Question key={m.id} message={m} /> : <Answer key={m.id} message={m} active={active} onCite={cite} chatId={chatId} jurisdictionId={jurisdictionId} />))}
        {streaming ? (
          <div className="flex flex-col gap-4">
            <p className="flex items-center gap-2 font-mono text-[0.6875rem] tracking-[0.1em] text-ink/55 uppercase">
              <span className="size-1.5 animate-pulse bg-cobalt" aria-hidden="true" />
              {stageLabel[streaming.stage]}
            </p>
            {streaming.text ? (
              <div className="text-lg">
                <AnswerText text={streaming.text} messageId="streaming" pending />
              </div>
            ) : null}
          </div>
        ) : null}
        {error ? (
          <p role="alert" className="border-l-2 border-coral bg-coral/10 px-3 py-2 text-sm text-ink">
            {error}
          </p>
        ) : null}
        <div ref={bottom} />
      </div>

      <div className="flex flex-col gap-3">
        <form
          className="grid grid-cols-[1fr_auto] border border-ink/10"
          onSubmit={(e) => {
            e.preventDefault();
            void ask(draft);
          }}
        >
          <div className="flex min-h-[9rem] flex-col bg-paper-deep">
            <label htmlFor="ask-input" className="sr-only">
              Your question
            </label>
            <textarea
              id="ask-input"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void ask(draft);
                }
              }}
              rows={3}
              maxLength={2000}
              disabled={limitReached}
              placeholder={limitReached ? "You've reached today's limit. It resets at midnight UTC." : messages.length ? "Ask a follow-up question…" : "For example: can my landlord increase the rent in the middle of my tenancy?"}
              className="flex-1 resize-none bg-transparent px-4 pt-4 text-lg text-ink outline-none placeholder:text-ink/45 focus-visible:bg-white/60"
            />
            <p className="px-4 pb-3 text-xs text-ink/55">We remove names, phone numbers, emails and addresses before anything is sent to the AI.</p>
          </div>
          <button
            type="submit"
            aria-label="Ask"
            disabled={Boolean(streaming) || draft.trim().length < 3 || limitReached || !jurisdictionId}
            className="flex w-20 items-center justify-center bg-cobalt text-paper outline-none transition-colors hover:bg-cobalt-deep focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-lime disabled:cursor-not-allowed disabled:opacity-80 sm:w-28"
          >
            <ArrowUpIcon className="size-9" strokeWidth={1.5} />
          </button>
        </form>
        {messages.length === 0 && !streaming ? (
          <div className="flex flex-wrap gap-1">
            {suggestions.map((s, i) => (
              <button
                key={s}
                type="button"
                onClick={() => setDraft(s)}
                className={cn("px-2 py-1 text-[0.8125rem] text-ink outline-none focus-visible:outline-2 focus-visible:outline-ink", ["bg-coral", "bg-lilac", "bg-lime", "bg-blush", "bg-sun"][i % 5])}
              >
                {s}
              </button>
            ))}
          </div>
        ) : null}
        <p className="font-mono text-[0.625rem] tracking-[0.08em] text-ink/45 uppercase">
          {used} of {usage.limit} questions today
        </p>
      </div>

      {recent.length > 0 && messages.length === 0 ? (
        <section aria-labelledby="recent-ask" className="flex flex-col gap-3 border-t border-ink/10 pt-4">
          <h2 id="recent-ask" className="eyebrow">
            Earlier questions
          </h2>
          <ul className="divide-y divide-ink/10">
            {recent.map((c) => (
              <li key={c.id}>
                <Link href={`${routes.ask}/${c.id}`} className="group flex items-center justify-between gap-3 py-3 text-ink/80 outline-none hover:text-ink focus-visible:bg-white">
                  <span className="truncate">{c.title}</span>
                  <ArrowRightIcon className="size-4 shrink-0 text-ink/40 transition-transform group-hover:translate-x-1" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function Question({ message }: { message: StreamedMessage }) {
  return (
    <div className="msg-in flex flex-col items-end gap-1.5 self-end sm:max-w-[85%]">
      <p className="bg-paper-deep px-4 py-3 text-lg text-ink">{message.content}</p>
      {message.anonymised ? (
        <p className="font-mono text-[0.625rem] tracking-[0.06em] text-ink/50 uppercase">We removed personal details before sending this to the AI.</p>
      ) : null}
    </div>
  );
}

type AnswerProps = {
  message: StreamedMessage;
  active: { messageId: string; n: number } | null;
  onCite: (messageId: string, n: number) => void;
  chatId: string | null;
  jurisdictionId: string | null;
};

function Answer({ message, active, onCite, chatId, jurisdictionId }: AnswerProps) {
  const activeN = active?.messageId === message.id ? active.n : null;
  return (
    <article aria-label="Answer" className="msg-in flex flex-col gap-6">
      <div className="text-lg [&_p]:text-lg [&_li]:text-lg">
        <AnswerText text={message.status === "no_sources" ? noSourcesReply : message.content} messageId={message.id} valid={new Set(message.citations.map((c) => c.n))} activeN={activeN} onCite={(n) => onCite(message.id, n)} />
      </div>

      {message.citations.length > 0 ? (
        <section aria-label="Where this comes from" className="flex flex-col gap-3">
          <h2 className="eyebrow">Where this comes from</h2>
          <ol className="grid gap-px border border-ink/10 bg-ink/10 sm:grid-cols-2">
            {message.citations.map((c) => (
              <li
                key={c.n}
                id={`ask-source-${message.id}-${c.n}`}
                tabIndex={-1}
                className={cn("flex flex-col gap-3 p-4 outline-none transition-colors duration-500", activeN === c.n ? "bg-lime/40" : "bg-paper")}
              >
                <p className="flex items-start gap-2 text-sm text-ink">
                  <span className="mt-0.5 flex h-4 min-w-4 shrink-0 items-center justify-center bg-cobalt px-1 font-mono text-[0.625rem] text-paper">{c.n}</span>
                  {c.label}
                </p>
                <details className="group">
                  <summary className="cursor-pointer text-xs text-ink/60 outline-none hover:text-ink focus-visible:outline-2 focus-visible:outline-cobalt">Read the passage</summary>
                  <p className="mt-2 text-[0.8125rem] leading-relaxed whitespace-pre-line text-ink/80">{c.excerpt}</p>
                </details>
                <SourceCredit sourceName={c.sourceName} licence={c.licence} sourceUrl={c.sourceUrl} />
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <div className="flex flex-col gap-4 border-t border-ink/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="font-mono text-[0.625rem] tracking-[0.06em] text-ink/50 uppercase">{message.status === "ok" && message.citations.length > 0 ? aiDisclaimer : noAnswerDisclaimer}</p>
        <Link
          href={handoffHref(chatId, jurisdictionId, message.practiceArea ?? guessPracticeArea(message.content))}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 bg-ink px-5 text-sm text-paper outline-none transition-colors hover:bg-cobalt focus-visible:bg-cobalt max-sm:w-full"
        >
          Talk to a lawyer
          <ArrowRightIcon className="size-4" />
        </Link>
      </div>
    </article>
  );
}
