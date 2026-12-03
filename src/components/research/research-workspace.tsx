"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { AlertDialog } from "radix-ui";
import { Trash2Icon } from "lucide-react";

import { JurisdictionBadge } from "@/components/jurisdiction/jurisdiction-badge";
import { ArrowUpIcon, PlusIcon } from "@/components/marketing/icons";
import { AnswerText } from "@/components/research/answer-text";
import { SourcesPanel } from "@/components/research/sources-panel";
import { deleteChat } from "@/server/actions/chats";
import { aiDisclaimer, noAnswerDisclaimer, noSourcesReply } from "@/config/ai";
import { routes } from "@/config/site";
import type { ChatMessageView } from "@/lib/chat";
import { useChatStream } from "@/components/research/use-chat-stream";
import { cn } from "@/lib/utils";

type ChatListItem = {
  id: string;
  title: string;
  jurisdictionLabel: string | null;
};

type ResearchWorkspaceProps = {
  chats: ChatListItem[];
  chat: {
    id: string;
    title: string;
    jurisdictionId: string;
    jurisdictionLabel: string | null;
    messages: ChatMessageView[];
  } | null;
  newChat: { jurisdictionId: string | null; jurisdictionLabel: string | null };
  initialQuestion: string | null;
  usage: { used: number; limit: number };
  suggestions: string[];
};

const stageLabel = {
  searching: "Searching the library",
  writing: "Writing from the sources",
} as const;

export function ResearchWorkspace({
  chats: initialChats,
  chat,
  newChat,
  initialQuestion,
  usage,
  suggestions,
}: ResearchWorkspaceProps) {
  const [deleting, startDeleting] = useTransition();
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; title: string } | null>(null);
  const deleteOpener = useRef<HTMLElement | null>(null);
  const newResearchLink = useRef<HTMLAnchorElement>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [chats, setChats] = useState(initialChats);
  const [title, setTitle] = useState(chat?.title ?? "New research");
  const [draft, setDraft] = useState("");
  const [used, setUsed] = useState(usage.used);
  const [active, setActive] = useState<{ messageId: string; n: number } | null>(
    null,
  );
  const scroller = useRef<HTMLDivElement>(null);
  const autoAsked = useRef(false);

  const jurisdictionId = chat?.jurisdictionId ?? newChat.jurisdictionId;
  const jurisdictionLabel =
    chat?.jurisdictionLabel ?? newChat.jurisdictionLabel;
  const limitReached = used >= usage.limit;

  const onChatCreated = useCallback(
    (id: string, newTitle: string) => {
      setTitle(newTitle);
      setChats((prev) => [{ id, title: newTitle, jurisdictionLabel }, ...prev]);
      window.history.replaceState(null, "", `${routes.research}/${id}`);
    },
    [jurisdictionLabel],
  );
  const {
    chatId,
    messages,
    streaming,
    error,
    ask: send,
  } = useChatStream({
    initialChatId: chat?.id ?? null,
    initialMessages: chat?.messages ?? [],
    jurisdictionId,
    onChatCreated,
  });

  const ask = useCallback(
    async (question: string) => {
      setDraft("");
      setActive(null);
      const sent = await send(question);
      if (sent) setUsed((u) => u + 1);
      else setDraft(question);
    },
    [send],
  );

  // The sources panel follows the latest answer unless a citation was picked.
  const lastAnswer = useMemo(
    () =>
      [...messages]
        .reverse()
        .find((m) => m.role === "assistant" && m.citations.length > 0) ?? null,
    [messages],
  );
  const panelMessage =
    (active && messages.find((m) => m.id === active.messageId)) || lastAnswer;

  useEffect(() => {
    scroller.current?.scrollTo({
      top: scroller.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages.length, streaming?.text]);

  // A question sent from the dashboard prompt (?q=) is asked once on arrival.
  useEffect(() => {
    if (initialQuestion && !autoAsked.current && !chat) {
      autoAsked.current = true;
      window.history.replaceState(null, "", routes.research);
      void ask(initialQuestion);
    }
  }, [initialQuestion, chat, ask]);

  function removeChat(id: string, chatTitle: string) {
    if (streaming || deleting) return;
    deleteOpener.current = document.activeElement as HTMLElement | null;
    setDeleteError(null);
    setDeleteTarget({ id, title: chatTitle });
  }

  function confirmDelete() {
    if (!deleteTarget || deleting) return;
    const { id } = deleteTarget;
    setDeleteError(null);
    startDeleting(async () => {
      try {
        const result = await deleteChat(id);
        if (result.status === "error") { setDeleteError(result.message); return; }
        // A fresh page clears streamed state as well as the saved conversation and chat list.
        if (id === chatId) window.location.replace(routes.research);
        else {
          setChats((previous) => previous.filter((item) => item.id !== id));
          setDeleteTarget(null);
        }
      } catch {
        setDeleteError("We could not delete the chat. Please try again.");
      }
    });
  }

  function cite(messageId: string, n: number) {
    setActive({ messageId, n });
    // Focus whichever copy of the source is on screen (side panel on wide screens, inline otherwise).
    requestAnimationFrame(() => {
      const target = [
        `source-${messageId}-${n}`,
        `inline-source-${messageId}-${n}`,
      ]
        .map((id) => document.getElementById(id))
        .find((el) => el && el.offsetParent !== null);
      target?.focus();
      target?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
  }

  return (
    <div className="grid h-[calc(100dvh-var(--spacing-nav))] grid-cols-1 lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[15rem_minmax(0,1fr)_22rem]">
      {/* Chat list */}
      <nav
        aria-label="Research chats"
        className="hidden flex-col border-r border-ink/10 lg:flex"
      >
        <Link
          ref={newResearchLink}
          href={routes.research}
          className="flex h-12 shrink-0 items-center gap-2 border-b border-ink/10 px-4 text-sm text-ink outline-none hover:bg-white focus-visible:bg-white"
        >
          <PlusIcon className="size-4" />
          New research
        </Link>
        <ul className="flex-1 overflow-y-auto py-2" data-lenis-prevent>
          {chats.length === 0 ? (
            <li className="px-4 py-3 text-sm text-ink/50">
              Your research appears here.
            </li>
          ) : null}
          {chats.map((c) => (
            <li key={c.id} className={cn("flex items-center", c.id === chatId && "bg-white")}>
              <Link
                href={`${routes.research}/${c.id}`}
                aria-current={c.id === chatId ? "page" : undefined}
                className={cn(
                  "min-w-0 flex-1 truncate py-2 pl-4 pr-2 text-sm outline-none focus-visible:bg-white",
                  c.id === chatId
                    ? "bg-white text-ink"
                    : "text-ink/65 hover:bg-white/60 hover:text-ink",
                )}
              >
                {c.title}
              </Link>
              <button
                type="button"
                aria-label={`Delete chat: ${c.title}`}
                title={`Delete chat: ${c.title}`}
                onClick={() => removeChat(c.id, c.title)}
                disabled={Boolean(streaming) || deleting}
                className="mr-1 flex size-9 shrink-0 items-center justify-center text-ink/65 outline-none hover:bg-coral/20 hover:text-ink focus-visible:outline-2 focus-visible:outline-cobalt disabled:opacity-50"
              >
                <Trash2Icon className="size-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        <p className="border-t border-ink/10 px-4 py-3 font-mono text-[0.625rem] tracking-[0.08em] text-ink/50 uppercase">
          {used} / {usage.limit} today
        </p>
      </nav>

      {/* Thread */}
      <section aria-label="Research thread" className="flex min-h-0 flex-col">
        <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-ink/10 px-4">
          <h1 className="min-w-0 truncate text-sm text-ink">{title}</h1>
          <span className="flex shrink-0 items-center gap-2">
            {chatId ? (
              <button type="button" onClick={() => removeChat(chatId, title)} disabled={Boolean(streaming) || deleting}
                className="inline-flex min-h-9 items-center gap-1.5 border border-ink/20 px-2 text-xs text-ink outline-none hover:bg-coral/20 focus-visible:outline-2 focus-visible:outline-cobalt disabled:opacity-50">
                <Trash2Icon className="size-4" aria-hidden="true" />
                {deleting ? "Deleting…" : "Delete chat"}
              </button>
            ) : null}
            <JurisdictionBadge
              label={jurisdictionLabel}
              static={Boolean(chat)}
            />
            <Link
              href={routes.research}
              className="flex size-8 items-center justify-center border border-ink/15 bg-white lg:hidden"
              aria-label="New research"
            >
              <PlusIcon className="size-4" />
            </Link>
          </span>
        </header>

        <div
          ref={scroller}
          data-lenis-prevent
          className="min-h-0 flex-1 overflow-y-auto bg-white"
          role="log"
          aria-live="polite"
          aria-busy={Boolean(streaming)}
        >
          <div className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-8 sm:px-8">
            {messages.length === 0 && !streaming ? (
              <div className="flex flex-col gap-6 py-10">
                <p className="eyebrow">Research</p>
                <h2 className="text-[clamp(1.75rem,3.2vw,2.5rem)] leading-[1.04] tracking-[-0.045em] text-ink">
                  Ask about statutes and judgments in{" "}
                  {jurisdictionLabel ?? "your jurisdiction"}.
                </h2>
                <p className="max-w-xl text-ink/65">
                  Answers come only from the library, and every point links to
                  the passage it rests on. If the library doesn&apos;t cover it,
                  you&apos;ll be told.
                </p>
                <div className="flex flex-wrap gap-1">
                  {suggestions.map((s, i) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setDraft(s)}
                      className={cn(
                        "px-2 py-1 text-[0.8125rem] text-ink outline-none focus-visible:outline-2 focus-visible:outline-ink",
                        [
                          "bg-coral",
                          "bg-lilac",
                          "bg-lime",
                          "bg-blush",
                          "bg-sun",
                        ][i % 5],
                      )}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {messages.map((m) =>
              m.role === "user" ? (
                <div
                  key={m.id}
                  className="msg-in self-end bg-paper-deep px-4 py-3 text-[0.9375rem] text-ink sm:max-w-[80%]"
                >
                  {m.content}
                </div>
              ) : (
                <article
                  key={m.id}
                  className="msg-in flex flex-col gap-4"
                  aria-label="Answer"
                >
                  <AnswerText
                    text={m.status === "no_sources" ? noSourcesReply : m.content}
                    messageId={m.id}
                    valid={new Set(m.citations.map((c) => c.n))}
                    activeN={active?.messageId === m.id ? active.n : null}
                    onCite={(n) => cite(m.id, n)}
                  />
                  {m.citations.length > 0 ? (
                    <div className="xl:hidden">
                      <SourcesPanel
                        message={m}
                        activeN={active?.messageId === m.id ? active.n : null}
                        compact
                      />
                    </div>
                  ) : null}
                  <p className="font-mono text-[0.625rem] tracking-[0.06em] text-ink/50 uppercase">
                    {m.status === "ok" && m.citations.length > 0 ? aiDisclaimer : noAnswerDisclaimer}
                  </p>
                </article>
              ),
            )}

            {streaming ? (
              <article
                className="flex flex-col gap-3"
                aria-label="Answer in progress"
              >
                <p className="flex items-center gap-2 font-mono text-[0.625rem] tracking-[0.1em] text-ink/65 uppercase">
                  <span
                    className="size-1.5 animate-pulse bg-cobalt"
                    aria-hidden="true"
                  />
                  {stageLabel[streaming.stage]}
                </p>
                {streaming.text ? (
                  <AnswerText
                    text={streaming.text}
                    messageId="streaming"
                    pending
                  />
                ) : null}
              </article>
            ) : null}

            {error ? (
              <p
                role="alert"
                className="border-l-2 border-coral bg-coral/10 px-3 py-2 text-sm text-ink"
              >
                {error}
              </p>
            ) : null}
          </div>
        </div>

        {/* Input, styled like the dashboard prompt */}
        <form
          className="grid shrink-0 grid-cols-[1fr_auto] border-t border-ink/10"
          onSubmit={(e) => {
            e.preventDefault();
            void ask(draft);
          }}
        >
          <div className="flex flex-col bg-paper-deep">
            <label htmlFor="research-input" className="sr-only">
              Ask a legal question
            </label>
            <textarea
              id="research-input"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void ask(draft);
                }
              }}
              rows={2}
              maxLength={2000}
              disabled={limitReached}
              placeholder={
                limitReached
                  ? "You've reached today's limit. It resets at midnight UTC."
                  : "Ask a follow-up or a new question…"
              }
              className="min-h-[4.5rem] resize-none bg-transparent px-4 pt-3 text-[0.9375rem] text-ink outline-none placeholder:text-ink/65 focus-visible:bg-white/60"
            />
            <p className="px-4 pb-2 font-mono text-[0.5625rem] tracking-[0.08em] text-ink/65 uppercase">
              Enter to send · Shift+Enter for a new line
            </p>
          </div>
          <button
            type="submit"
            aria-label="Ask"
            disabled={
              Boolean(streaming) ||
              draft.trim().length < 3 ||
              limitReached ||
              !jurisdictionId
            }
            className="flex w-16 items-center justify-center bg-cobalt text-paper outline-none transition-colors hover:bg-cobalt-deep focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-lime disabled:cursor-not-allowed disabled:opacity-70 sm:w-24"
          >
            <ArrowUpIcon className="size-7" strokeWidth={1.5} />
          </button>
        </form>
      </section>

      {/* Sources */}
      <aside
        aria-label="Sources"
        className="hidden min-h-0 flex-col border-l border-ink/10 xl:flex"
      >
        <p className="flex h-12 shrink-0 items-center border-b border-ink/10 px-4 font-mono text-[0.6875rem] tracking-[0.1em] text-ink/60 uppercase">
          Sources
        </p>
        <div className="min-h-0 flex-1 overflow-y-auto" data-lenis-prevent>
          {panelMessage ? (
            <SourcesPanel
              message={panelMessage}
              activeN={active?.messageId === panelMessage.id ? active.n : null}
            />
          ) : (
            <p className="px-4 py-6 text-sm text-ink/50">
              The passages an answer relies on appear here, with where they come
              from.
            </p>
          )}
        </div>
      </aside>

      <AlertDialog.Root open={deleteTarget !== null} onOpenChange={(open) => {
        if (!open && !deleting) setDeleteTarget(null);
      }}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-sm" />
          <AlertDialog.Content
            className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 border border-ink/20 bg-paper p-6 shadow-xl outline-none sm:p-8"
            onEscapeKeyDown={(event) => { if (deleting) event.preventDefault(); }}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              const opener = deleteOpener.current;
              if (opener?.isConnected) opener.focus();
              else newResearchLink.current?.focus();
            }}
          >
            <p className="eyebrow mb-4">Research history</p>
            <AlertDialog.Title className="text-2xl tracking-tight text-ink">Delete this chat?</AlertDialog.Title>
            <AlertDialog.Description className="mt-3 text-sm leading-relaxed text-ink/75">
              “{deleteTarget?.title}” and all its messages will be permanently deleted. This cannot be undone.
            </AlertDialog.Description>
            {deleteError ? <p role="alert" className="mt-4 border-l-2 border-coral pl-3 text-sm text-ink">{deleteError}</p> : null}
            <div className="mt-6 flex justify-end gap-3">
              <AlertDialog.Cancel disabled={deleting} className="min-h-11 border border-ink/20 px-5 text-sm text-ink outline-none hover:bg-white focus-visible:outline-2 focus-visible:outline-cobalt disabled:opacity-50">
                Cancel
              </AlertDialog.Cancel>
              <button type="button" onClick={confirmDelete} disabled={deleting}
                className="inline-flex min-h-11 items-center gap-2 bg-ink px-5 text-sm text-paper outline-none hover:bg-ink/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt disabled:opacity-50">
                <Trash2Icon className="size-4" aria-hidden="true" />
                {deleting ? "Deleting…" : "Delete chat"}
              </button>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </div>
  );
}
