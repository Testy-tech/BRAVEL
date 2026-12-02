import type { Metadata } from "next";
import { Suspense } from "react";

import { DataList, DataRow } from "@/components/app/data-list";
import { EmptyState } from "@/components/app/empty-state";
import { LinkTabs } from "@/components/app/link-tabs";
import { PageHeader } from "@/components/app/page-header";
import { StatusTag } from "@/components/app/status-tag";
import { FindLawyerScene } from "@/components/marketing/illustrations/feature-scenes";
import { Reveal } from "@/components/motion/reveal";
import { Skeleton } from "@/components/ui/skeleton";
import { routes } from "@/config/site";
import { formatDate } from "@/lib/format";
import { formatJurisdictionLabel } from "@/lib/jurisdictions";
import { inboxStatusMeta, timeLeft, urgencyMeta, type RecipientStatus } from "@/lib/requests";
import { requestNow } from "@/server/now";
import { getActiveJurisdictions } from "@/server/queries/jurisdictions";
import { getPracticeAreas } from "@/server/queries/lawyer-profile";
import { getInbox } from "@/server/queries/requests";

export const metadata: Metadata = { title: "Inbox" };

const tabs = {
  new: { label: "New", statuses: ["sent"] },
  viewed: { label: "Opened", statuses: ["viewed"] },
  accepted: { label: "Accepted", statuses: ["accepted"] },
  declined: { label: "Declined", statuses: ["declined"] },
  closed: { label: "Closed", statuses: ["expired", "withdrawn"] },
} satisfies Record<string, { label: string; statuses: RecipientStatus[] }>;
type TabKey = keyof typeof tabs;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function InboxPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        eyebrow="Practice · Inbox"
        title="Requests from clients"
        description="Clients describe their matter without their name or contact details. If you accept and they confirm, you're connected and can see each other's details."
      />
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <Inbox searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Inbox({ searchParams }: { searchParams: SearchParams }) {
  const [params, items, jurisdictions, areas] = await Promise.all([searchParams, getInbox(), getActiveJurisdictions(), getPracticeAreas()]);
  const raw = Array.isArray(params.tab) ? params.tab[0] : params.tab;
  const tab: TabKey = raw && raw in tabs ? (raw as TabKey) : "new";
  const statuses: readonly RecipientStatus[] = tabs[tab].statuses;
  const rows = items.filter((i) => statuses.includes(i.status));
  const now = await requestNow();

  return (
    <div className="flex flex-col gap-6">
      <LinkTabs
        label="Filter requests"
        current={tab}
        tabs={(Object.keys(tabs) as TabKey[]).map((k) => {
          const s: readonly RecipientStatus[] = tabs[k].statuses;
          return { key: k, label: tabs[k].label, href: `${routes.inbox}?tab=${k}`, count: items.filter((i) => s.includes(i.status)).length };
        })}
      />
      {rows.length === 0 ? (
        <EmptyState
          art={<FindLawyerScene className="size-full" />}
          title={tab === "new" ? "No new requests." : "Nothing here."}
          description={tab === "new" ? "Clients in your practice areas and places can send you requests once your profile is verified and you're accepting new clients." : undefined}
        />
      ) : (
        <Reveal on="mount" as="div">
          <DataList label={tabs[tab].label}>
            {rows.map((item) => (
              <DataRow
                key={item.recipientId}
                href={`${routes.inbox}/${item.recipientId}`}
                lead={formatDate(item.sentAt)}
                title={`${areas.find((a) => a.id === item.practiceAreaId)?.name ?? "Request"} · ${formatJurisdictionLabel(jurisdictions, item.jurisdictionId)}`}
                meta={item.summary}
                trailing={
                  <>
                    {item.status === "sent" || item.status === "viewed" ? (
                      <span className="hidden font-mono text-[0.625rem] tracking-[0.08em] text-ink/55 uppercase sm:inline">
                        {urgencyMeta[item.urgency].label} · {timeLeft(item.expiresAt, now)}
                      </span>
                    ) : null}
                    <StatusTag tone={inboxStatusMeta[item.status].tone}>{inboxStatusMeta[item.status].label}</StatusTag>
                  </>
                }
              />
            ))}
          </DataList>
        </Reveal>
      )}
    </div>
  );
}
