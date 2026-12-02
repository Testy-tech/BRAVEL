import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { DataList, DataRow } from "@/components/app/data-list";
import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { StatusTag } from "@/components/app/status-tag";
import { FindLawyerScene } from "@/components/marketing/illustrations/feature-scenes";
import { Reveal } from "@/components/motion/reveal";
import { Skeleton } from "@/components/ui/skeleton";
import { routes } from "@/config/site";
import { formatDate } from "@/lib/format";
import { verificationStatusMeta } from "@/lib/lawyer";
import { cn } from "@/lib/utils";
import { adminLawyerTabs, listLawyersForReview, type AdminLawyerTab } from "@/server/queries/admin-lawyers";

export const metadata: Metadata = { title: "Verification · Admin" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const tabLabels: Record<AdminLawyerTab, string> = {
  pending: "Pending",
  verified: "Verified",
  rejected: "Changes needed",
  suspended: "Suspended",
  expiring: "Expiring soon",
  draft: "Drafts",
};

export default function AdminLawyersPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader eyebrow="[Admin] Verification" title="Lawyer verification" description="Check each lawyer's enrolment and documents before they appear to clients." />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Queue searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Queue({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const raw = Array.isArray(params.tab) ? params.tab[0] : params.tab;
  const tab = adminLawyerTabs.find((t) => t === raw) ?? "pending";
  const { rows, counts } = await listLawyersForReview(tab);

  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Filter lawyers" className="flex flex-wrap gap-1 bg-paper-deep p-1">
        {adminLawyerTabs.map((t) => (
          <Link
            key={t}
            href={`${routes.adminLawyers}?tab=${t}`}
            aria-current={t === tab ? "page" : undefined}
            className={cn(
              "flex h-9 items-center gap-2 px-3 text-sm outline-none transition-colors focus-visible:outline-2 focus-visible:outline-cobalt",
              t === tab ? "bg-white text-ink" : "text-ink/65 hover:text-ink",
            )}
          >
            {tabLabels[t]}
            <span className="font-mono text-[0.625rem] text-ink/50">{counts[t]}</span>
          </Link>
        ))}
      </nav>
      {rows.length === 0 ? (
        <EmptyState art={<FindLawyerScene className="size-full" />} title="Nothing here" description={tab === "pending" ? "No lawyers are waiting for review." : "No lawyers in this list."} />
      ) : (
        <Reveal on="mount" as="div">
          <DataList label={tabLabels[tab]}>
            {rows.map((r, i) => {
              const meta = verificationStatusMeta[r.status];
              return (
                <DataRow
                  key={r.id}
                  href={`${routes.adminLawyers}/${r.id}`}
                  lead={String(i + 1).padStart(2, "0")}
                  title={r.name}
                  meta={[r.enrolmentNumber ?? "No enrolment no.", r.submittedAt ? `Submitted ${formatDate(r.submittedAt)}` : null, r.expiresAt ? `Expires ${formatDate(r.expiresAt)}` : null].filter(Boolean).join(" · ")}
                  trailing={<StatusTag tone={meta.tone}>{meta.label}</StatusTag>}
                />
              );
            })}
          </DataList>
        </Reveal>
      )}
    </div>
  );
}
