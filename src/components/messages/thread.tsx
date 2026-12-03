"use client";

import { ArrowUpIcon, PaperclipIcon } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { ReportButton } from "@/components/moderation/report-button";
import { checkFile, uploadToBucket } from "@/components/lawyer/upload";
import { subscribeAsUser } from "@/lib/supabase/realtime";
import { cn } from "@/lib/utils";
import { attachmentTypes, messageLimits } from "@/lib/validation/messages";
import {
  getAttachmentUrl,
  markThreadRead,
  sendMessage,
} from "@/server/actions/messages";
import type { ThreadMessage } from "@/server/queries/messages";

type Props = {
  connectionId: string;
  meId: string;
  otherName: string;
  initial: ThreadMessage[];
  canWrite: boolean;
};

type Row = {
  id: string;
  sender_id: string;
  body: string;
  attachment_path: string | null;
  attachment_name: string | null;
  created_at: string;
  read_at: string | null;
};
const fromRow = (r: Row): ThreadMessage => ({
  id: r.id,
  senderId: r.sender_id,
  body: r.body,
  attachmentPath: r.attachment_path,
  attachmentName: r.attachment_name,
  createdAt: r.created_at,
  readAt: r.read_at,
});

const timeFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

/**
 * The conversation for one connection: live through Supabase Realtime (RLS applies), optimistic
 * sending, read receipts, and attachments that go straight to private storage.
 */
export function Thread({
  connectionId,
  meId,
  otherName,
  initial,
  canWrite,
}: Props) {
  const [messages, setMessages] =
    useState<(ThreadMessage & { pending?: boolean })[]>(initial);
  const [draft, setDraft] = useState("");
  const [uploading, setUploading] = useState(false);
  const [, startTransition] = useTransition();
  const scroller = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  // Live updates: new messages and read receipts.
  useEffect(() => {
    const unsubscribe = subscribeAsUser((supabase) =>
      supabase
        .channel(`messages:${connectionId}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "messages",
            filter: `connection_id=eq.${connectionId}`,
          },
          (payload) => {
            const m = fromRow(payload.new as Row);
            setMessages((prev) =>
              prev.some((x) => x.id === m.id) ? prev : [...prev, m],
            );
            if (m.senderId !== meId) void markThreadRead(connectionId);
          },
        )
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "messages",
            filter: `connection_id=eq.${connectionId}`,
          },
          (payload) => {
            const m = fromRow(payload.new as Row);
            setMessages((prev) =>
              prev.map((x) => (x.id === m.id ? { ...x, readAt: m.readAt } : x)),
            );
          },
        ),
    );
    void markThreadRead(connectionId);
    return unsubscribe;
  }, [connectionId, meId]);

  // Keep the newest message in view.
  useEffect(() => {
    const el = scroller.current;
    if (el)
      el.scrollTo({
        top: el.scrollHeight,
        behavior: messages.length > initial.length ? "smooth" : "auto",
      });
  }, [messages.length, initial.length]);

  function post(body: string, attachment?: { path: string; name: string }) {
    const tempId = `temp-${crypto.randomUUID()}`;
    setMessages((prev) => [
      ...prev,
      {
        id: tempId,
        senderId: meId,
        body,
        attachmentPath: attachment?.path ?? null,
        attachmentName: attachment?.name ?? null,
        createdAt: new Date().toISOString(),
        readAt: null,
        pending: true,
      },
    ]);
    startTransition(async () => {
      const r = await sendMessage({
        connectionId,
        body,
        attachmentPath: attachment?.path,
        attachmentName: attachment?.name,
      });
      if (r.status === "error") {
        setMessages((prev) => prev.filter((m) => m.id !== tempId));
        toast.error(r.message);
        if (!attachment) setDraft(body);
        return;
      }
      // Replace the optimistic copy (Realtime may already have delivered the real one).
      setMessages((prev) => {
        const withoutTemp = prev.filter((m) => m.id !== tempId);
        return withoutTemp.some((m) => m.id === r.message.id)
          ? withoutTemp
          : [...withoutTemp, r.message];
      });
    });
  }

  function submit() {
    const body = draft.trim();
    if (!body) return;
    setDraft("");
    post(body);
  }

  async function attach(file: File) {
    const problem = checkFile(file, {
      maxBytes: messageLimits.attachmentBytes,
      types: attachmentTypes,
    });
    if (problem)
      return toast.error(
        problem.replace(
          "Use a PDF, JPG or PNG file.",
          "Use a PDF, Word, JPG or PNG file.",
        ),
      );
    setUploading(true);
    const up = await uploadToBucket(
      "message-attachments",
      "file",
      file,
      connectionId,
    );
    setUploading(false);
    if ("error" in up) return toast.error(up.error);
    post(draft.trim(), { path: up.path, name: file.name.slice(0, 200) });
    setDraft("");
  }

  async function open(path: string) {
    const r = await getAttachmentUrl(path);
    if ("error" in r) toast.error(r.error);
    else window.location.assign(r.url);
  }

  const lastMineRead = [...messages]
    .reverse()
    .find((m) => m.senderId === meId && !m.pending);

  return (
    <div className="flex flex-col border border-ink/10 bg-white">
      <div
        ref={scroller}
        data-lenis-prevent
        className="flex h-[min(32rem,60vh)] flex-col gap-3 overflow-y-auto p-4 sm:p-5"
        role="log"
        aria-live="polite"
        aria-label={`Conversation with ${otherName}`}
      >
        {messages.length === 0 ? (
          <p className="m-auto max-w-xs text-center text-sm text-ink/55">
            No messages yet. Say hello and share what {otherName.split(" ")[0]}{" "}
            needs to know.
          </p>
        ) : (
          messages.map((m) => {
            const mine = m.senderId === meId;
            return (
              <div
                key={m.id}
                className={cn(
                  "msg-in flex max-w-[85%] flex-col gap-1",
                  mine ? "items-end self-end" : "items-start self-start",
                )}
              >
                <div
                  className={cn(
                    "flex flex-col gap-2 px-4 py-3 text-[0.9375rem] leading-relaxed",
                    mine
                      ? "bg-ink text-paper"
                      : "border border-ink/10 bg-paper text-ink",
                    m.pending && "opacity-60",
                  )}
                >
                  {m.body ? (
                    <p className="whitespace-pre-wrap break-words">{m.body}</p>
                  ) : null}
                  {m.attachmentPath ? (
                    <button
                      type="button"
                      onClick={() => void open(m.attachmentPath as string)}
                      disabled={m.pending}
                      className={cn(
                        "flex items-center gap-2 text-left text-sm underline-offset-4 outline-none hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt",
                        mine ? "text-lime" : "text-cobalt",
                      )}
                    >
                      <PaperclipIcon
                        className="size-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span className="truncate">
                        {m.attachmentName ?? "Attachment"}
                      </span>
                    </button>
                  ) : null}
                </div>
                {!mine && !m.pending ? <ReportButton message={m.id} /> : null}
                <p className="font-mono text-[0.5625rem] tracking-[0.08em] text-ink/45 uppercase">
                  {m.pending
                    ? "Sending…"
                    : timeFmt.format(new Date(m.createdAt))}
                  {mine && m.id === lastMineRead?.id && m.readAt
                    ? " · Read"
                    : ""}
                </p>
              </div>
            );
          })
        )}
      </div>

      {canWrite ? (
        <form
          className="flex items-end gap-2 border-t border-ink/10 p-3"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <input
            ref={fileInput}
            type="file"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            accept={attachmentTypes.join(",")}
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) void attach(f);
            }}
          />
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            disabled={uploading}
            className="flex size-11 shrink-0 items-center justify-center border border-ink/15 text-ink outline-none transition-colors hover:border-ink focus-visible:outline-2 focus-visible:outline-cobalt disabled:opacity-50"
          >
            <PaperclipIcon className="size-4" aria-hidden="true" />
            <span className="sr-only">
              {uploading ? "Uploading…" : "Attach a file"}
            </span>
          </button>
          <label htmlFor="message" className="sr-only">
            Message
          </label>
          <textarea
            id="message"
            rows={1}
            value={draft}
            maxLength={messageLimits.body}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing
              ) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder={`Message ${otherName.split(" ")[0]}…`}
            className="max-h-40 min-h-11 flex-1 resize-none border border-ink/15 bg-paper px-3 py-2.5 text-[0.9375rem] text-ink outline-none placeholder:text-ink/45 focus-visible:border-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-cobalt [field-sizing:content]"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            className="flex size-11 shrink-0 items-center justify-center bg-cobalt text-paper outline-none transition-colors hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt disabled:opacity-40"
          >
            <ArrowUpIcon className="size-5" aria-hidden="true" />
            <span className="sr-only">Send</span>
          </button>
        </form>
      ) : (
        <p className="border-t border-ink/10 px-4 py-3 font-mono text-[0.625rem] tracking-[0.1em] text-ink/55 uppercase">
          This conversation is closed. It stays here for your records.
        </p>
      )}
    </div>
  );
}
