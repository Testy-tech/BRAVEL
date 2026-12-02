import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { StatusTag } from "@/components/app/status-tag";
import { ArrowRightIcon } from "@/components/marketing/icons";
import { Reveal } from "@/components/motion/reveal";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { routes } from "@/config/site";
import { formatDate } from "@/lib/format";
import { formatJurisdictionLabel } from "@/lib/jurisdictions";
import { recipientStatusMeta, requestStatusMeta, timeLeft } from "@/lib/requests";
import { requestNow } from "@/server/now";
import { getActiveJurisdictions } from "@/server/queries/jurisdictions";
import { getPracticeAreas } from "@/server/queries/lawyer-profile";
import { getMyRequests } from "@/server/queries/requests";

export const metadata: Metadata = { title: "My requests" };

export default function RequestsPage() {
  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        eyebrow="Clients · Requests"
        title="My requests"
        description="Matters you've sent to lawyers. Requests stay open for 72 hours."
        actions={
          <Button asChild>
            <Link href={routes.newRequest}>New request</Link>
          </Button>
        }
      />
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <RequestList />
      </Suspense>
    </div>
  );
}

async function RequestList() {
  const [requests, jurisdictions, areas] = await Promise.all([getMyRequests(), getActiveJurisdictions(), getPracticeAreas()]);
  const now = await requestNow();

  if (requests.length === 0) {
    return (
      <EmptyState
        title="No requests yet."
        description="Describe your matter once and choose up to three verified lawyers. Your name and contact details stay private until you decide to connect."
        action={
          <Button asChild>
            <Link href={routes.newRequest}>Find a lawyer for your matter</Link>
          </Button>
        }
      />
    );
  }

  return (
    <Reveal as="ul" on="mount" stagger={0.05} className="flex flex-col gap-px border border-ink/10 bg-ink/10">
      {requests.map((r) => {
        const status = requestStatusMeta[r.status];
        return (
          <li key={r.id} className="group relative bg-paper transition-colors duration-500 hover:bg-white">
            <div className="grid gap-4 p-5 lg:grid-cols-[1fr_auto] lg:items-center lg:p-6">
              <div className="flex min-w-0 flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusTag tone={status.tone}>{status.label}</StatusTag>
                  <span className="font-mono text-[0.625rem] tracking-[0.08em] text-ink/55 uppercase">
                    {formatDate(r.createdAt)} · {formatJurisdictionLabel(jurisdictions, r.jurisdictionId)}
                    {r.status === "open" ? ` · ${timeLeft(r.expiresAt, now)}` : ""}
                  </span>
                </div>
                <h2 className="text-lg leading-tight tracking-[-0.02em] text-ink">
                  <Link href={`${routes.requests}/${r.id}`} className="outline-none after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-cobalt">
                    {areas.find((a) => a.id === r.practiceAreaId)?.name ?? "Request"}
                  </Link>
                </h2>
                <p className="line-clamp-1 text-sm text-ink/65">{r.summary}</p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <ul className="flex flex-wrap gap-2" aria-label="Lawyers">
                  {r.recipients.map((x) => (
                    <li key={x.id} className="flex items-center gap-2 border border-ink/10 bg-white py-1 pr-1 pl-2.5 text-xs text-ink">
                      {x.lawyer?.name ?? "Lawyer"}
                      <StatusTag tone={recipientStatusMeta[x.status].tone}>{recipientStatusMeta[x.status].label}</StatusTag>
                    </li>
                  ))}
                </ul>
                <ArrowRightIcon className="size-4 text-ink/40 transition-transform duration-500 group-hover:translate-x-1" />
              </div>
            </div>
          </li>
        );
      })}
    </Reveal>
  );
}
