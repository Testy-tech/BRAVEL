import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Notice } from "@/components/app/notice";
import { PageHeader } from "@/components/app/page-header";
import { Section } from "@/components/app/section";
import { StatusTag } from "@/components/app/status-tag";
import { JurisdictionBadge } from "@/components/jurisdiction/jurisdiction-badge";
import { Reveal } from "@/components/motion/reveal";
import { RespondActions } from "@/components/requests/respond-actions";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { routes } from "@/config/site";
import { formatDateTime } from "@/lib/format";
import { formatJurisdictionLabel } from "@/lib/jurisdictions";
import { inboxStatusMeta, timeLeft, urgencyMeta } from "@/lib/requests";
import { createClient } from "@/lib/supabase/server";
import { requestNow } from "@/server/now";
import { getActiveJurisdictions } from "@/server/queries/jurisdictions";
import { getPracticeAreas } from "@/server/queries/lawyer-profile";
import { getInbox } from "@/server/queries/requests";

export const metadata: Metadata = { title: "Request" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function InboxItemPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <InboxItem params={params} />
    </Suspense>
  );
}

async function InboxItem({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  // Opening a new request marks it "viewed" (the function ignores anything not in "sent").
  const supabase = await createClient();
  await supabase.rpc("mark_request_viewed", { p_recipient_id: id });

  const [items, jurisdictions, areas] = await Promise.all([getInbox(), getActiveJurisdictions(), getPracticeAreas()]);
  const item = items.find((i) => i.recipientId === id);
  if (!item) notFound();

  const now = await requestNow();
  const canAnswer = (item.status === "sent" || item.status === "viewed") && item.requestStatus === "open" && new Date(item.expiresAt).getTime() > now;
  const meta = inboxStatusMeta[item.status];
  const area = areas.find((a) => a.id === item.practiceAreaId)?.name ?? "Request";

  return (
    <div className="flex flex-col gap-10">
      <Link href={routes.inbox} className="w-fit font-mono text-[0.6875rem] tracking-[0.1em] text-ink/60 uppercase outline-none hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cobalt">
        ← Inbox
      </Link>
      <PageHeader
        eyebrow={`Received ${formatDateTime(item.sentAt)}`}
        title={area}
        actions={
          <div className="flex items-center gap-2">
            <JurisdictionBadge static label={formatJurisdictionLabel(jurisdictions, item.jurisdictionId)} />
            <StatusTag tone={meta.tone}>{meta.label}</StatusTag>
          </div>
        }
      />

      <Reveal on="mount" className="flex flex-col gap-12">
        {item.connectionId ? (
          <Notice
            tone="success"
            eyebrow="Connected"
            title="The client confirmed. You're connected."
            actions={
              <Button asChild>
                <Link href={`${routes.connections}/${item.connectionId}`}>Open connection</Link>
              </Button>
            }
          />
        ) : item.status === "accepted" ? (
          <Notice tone="info" eyebrow="Accepted" title="Waiting for the client to confirm.">
            They choose whether to connect and share their contact details. You&apos;ll see them here when they do.
          </Notice>
        ) : null}

        <Section index={1} label="Matter" title="What the client wrote">
          <p className="max-w-2xl text-[0.9375rem] leading-relaxed whitespace-pre-line text-ink/85">{item.summary}</p>
          <dl className="mt-8 grid max-w-2xl gap-px border border-ink/10 bg-ink/10 sm:grid-cols-3">
            {[
              { label: "Urgency", value: urgencyMeta[item.urgency].label },
              { label: "Budget", value: item.budgetRange ?? "Not given" },
              { label: "Closes", value: item.status === "sent" || item.status === "viewed" ? timeLeft(item.expiresAt, now) : "–" },
            ].map((f) => (
              <div key={f.label} className="flex flex-col gap-1 bg-paper p-4">
                <dt className="font-mono text-[0.625rem] tracking-[0.1em] text-ink/55 uppercase">{f.label}</dt>
                <dd className="text-[0.9375rem] text-ink">{f.value}</dd>
              </div>
            ))}
          </dl>
        </Section>

        {canAnswer ? (
          <Section index={2} label="Your answer" title="Can you help?" description="If you accept, the client decides whether to connect. Their name and contact details are shared only if they confirm.">
            <RespondActions recipientId={item.recipientId} />
          </Section>
        ) : item.status === "declined" ? (
          <Section index={2} label="Your answer" title="You declined">
            {item.declineReason ? <p className="text-sm text-ink/70">“{item.declineReason}”</p> : <p className="text-sm text-ink/60">No reason given.</p>}
          </Section>
        ) : null}
      </Reveal>
    </div>
  );
}
