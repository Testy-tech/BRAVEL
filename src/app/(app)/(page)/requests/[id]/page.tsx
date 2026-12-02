import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Notice } from "@/components/app/notice";
import { PageHeader } from "@/components/app/page-header";
import { Section } from "@/components/app/section";
import { StatusTag } from "@/components/app/status-tag";
import { LawyerAvatar } from "@/components/directory/lawyer-avatar";
import { ConfirmDialog } from "@/components/requests/confirm-dialog";
import { RecipientActions } from "@/components/requests/recipient-actions";
import { SendMore } from "@/components/requests/send-more";
import { Timeline, type TimelineEvent } from "@/components/requests/timeline";
import { Reveal } from "@/components/motion/reveal";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { routes } from "@/config/site";
import { formatJurisdictionLabel } from "@/lib/jurisdictions";
import { recipientStatusMeta, requestStatusMeta, timeLeft, urgencyMeta } from "@/lib/requests";
import { withdrawRequest } from "@/server/actions/requests";
import { requestNow } from "@/server/now";
import { getActiveJurisdictions } from "@/server/queries/jurisdictions";
import { getPracticeAreas } from "@/server/queries/lawyer-profile";
import { getMyRequest, type ClientRequest } from "@/server/queries/requests";

export const metadata: Metadata = { title: "Request" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function RequestPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<Skeleton className="h-[32rem] w-full" />}>
      <RequestDetail params={params} />
    </Suspense>
  );
}

async function RequestDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const [request, jurisdictions, areas] = await Promise.all([getMyRequest(id), getActiveJurisdictions(), getPracticeAreas()]);
  if (!request) notFound();

  const now = await requestNow();
  const status = requestStatusMeta[request.status];
  const isOpen = request.status === "open" && new Date(request.expiresAt).getTime() > now;
  const openRecipients = request.recipients.filter((r) => ["sent", "viewed", "accepted"].includes(r.status));
  const area = areas.find((a) => a.id === request.practiceAreaId)?.name ?? "Request";
  const place = formatJurisdictionLabel(jurisdictions, request.jurisdictionId);

  return (
    <div className="flex flex-col gap-10">
      <Link href={routes.requests} className="w-fit font-mono text-[0.6875rem] tracking-[0.1em] text-ink/60 uppercase outline-none hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cobalt">
        ← My requests
      </Link>
      <PageHeader
        eyebrow={`${place} · ${urgencyMeta[request.urgency].label}`}
        title={area}
        description={isOpen ? `Open for ${timeLeft(request.expiresAt, now).replace(" left", "")} more. You can withdraw at any time.` : undefined}
        actions={<StatusTag tone={status.tone}>{status.label}</StatusTag>}
      />

      {request.connectionId ? (
        <Notice
          tone="success"
          eyebrow="Connected"
          title="You're connected with your lawyer."
          actions={
            <Button asChild>
              <Link href={`${routes.connections}/${request.connectionId}`}>Open connection</Link>
            </Button>
          }
        >
          Their contact details are on the connection page.
        </Notice>
      ) : null}

      <Reveal on="mount" className="grid gap-12 lg:grid-cols-[1fr_20rem]">
        <div className="flex flex-col gap-12">
          <Section index={1} label="Lawyers" title="Who has your request">
            <ul className="divide-y divide-ink/10 border-y border-ink/10">
              {request.recipients.map((r) => {
                const meta = recipientStatusMeta[r.status];
                const name = r.lawyer?.name ?? "Lawyer";
                return (
                  <li key={r.id} className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-4">
                      <LawyerAvatar name={name} photoPath={r.lawyer?.photoPath ?? null} className="size-12 text-xs" />
                      <div className="flex min-w-0 flex-col gap-1">
                        <p className="text-[0.9375rem] text-ink">{name}</p>
                        <p className="truncate text-xs text-ink/60">{r.lawyer?.headline ?? ""}</p>
                        {r.status === "declined" && r.declineReason ? <p className="text-xs text-ink/70">“{r.declineReason}”</p> : null}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                      <StatusTag tone={meta.tone}>{meta.label}</StatusTag>
                      <RecipientActions recipientId={r.id} lawyerName={name} status={r.status} summaryConsentId={r.summaryConsentId} requestOpen={isOpen} />
                    </div>
                  </li>
                );
              })}
            </ul>
            {isOpen ? (
              <div className="mt-6 flex flex-wrap gap-2">
                {openRecipients.length < 3 ? (
                  <SendMore
                    requestId={request.id}
                    details={{ jurisdictionId: request.jurisdictionId, practiceAreaId: request.practiceAreaId, summary: request.summary, urgency: request.urgency, budgetRange: request.budgetRange ?? "" }}
                    exclude={request.recipients.map((r) => r.lawyerId)}
                    slots={3 - openRecipients.length}
                  />
                ) : null}
                <ConfirmDialog
                  trigger={<Button variant="ghost">Withdraw request</Button>}
                  title="Withdraw this request?"
                  description="Every lawyer you sent it to will lose access straight away. You can send a new request later."
                  confirmLabel="Withdraw"
                  destructive
                  action={withdrawRequest.bind(null, request.id)}
                />
              </div>
            ) : null}
          </Section>

          <Section index={2} label="Summary" title="What the lawyers see">
            <p className="max-w-2xl text-[0.9375rem] leading-relaxed whitespace-pre-line text-ink/80">{request.summary}</p>
            {request.budgetRange ? <p className="mt-4 font-mono text-[0.6875rem] tracking-[0.08em] text-ink/55 uppercase">Budget · {request.budgetRange}</p> : null}
          </Section>
        </div>

        <aside aria-label="Timeline" className="flex flex-col gap-4 lg:border-l lg:border-ink/10 lg:pl-8">
          <p className="eyebrow">Timeline</p>
          <Timeline label="Request timeline" events={timelineFor(request, now)} />
        </aside>
      </Reveal>
    </div>
  );
}

function timelineFor(request: ClientRequest, now: number): TimelineEvent[] {
  // Lawyers picked in the first step were sent together with the request; later ones one by one.
  const created = new Date(request.createdAt).getTime();
  const firstBatch = request.recipients.filter((r) => new Date(r.sentAt).getTime() - created < 60_000);
  const events: TimelineEvent[] = [
    { at: request.createdAt, label: `Sent to ${firstBatch.length} ${firstBatch.length === 1 ? "lawyer" : "lawyers"}` },
    ...request.recipients.filter((r) => !firstBatch.includes(r)).map((r) => ({ at: r.sentAt, label: `Sent to ${r.lawyer?.name ?? "another lawyer"}` })),
    ...request.recipients
      .filter((r) => r.respondedAt)
      .map((r) => ({ at: r.respondedAt as string, label: `${r.lawyer?.name ?? "A lawyer"} ${r.status === "declined" ? "declined" : "accepted"}` })),
  ].sort((a, b) => a.at.localeCompare(b.at));

  const live = new Date(request.expiresAt).getTime() > now;
  if (request.status === "open" && live) {
    const accepted = request.recipients.some((r) => r.status === "accepted");
    events.push({ at: request.expiresAt, label: "Request closes", detail: accepted ? "Choose who to connect with before then." : "Waiting for lawyers to reply.", tone: "now" });
  } else if (request.status !== "open") {
    events.push({ at: request.status === "expired" ? request.expiresAt : request.updatedAt, label: requestStatusMeta[request.status].label });
  }
  return events;
}
