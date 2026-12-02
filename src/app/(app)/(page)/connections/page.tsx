import type { Metadata } from "next";
import { Suspense } from "react";

import { DataList, DataRow } from "@/components/app/data-list";
import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { StatusTag } from "@/components/app/status-tag";
import { ConsentScene } from "@/components/marketing/illustrations/feature-scenes";
import { Reveal } from "@/components/motion/reveal";
import { Skeleton } from "@/components/ui/skeleton";
import { routes } from "@/config/site";
import { formatDate } from "@/lib/format";
import { connectionStatusMeta } from "@/lib/requests";
import { getPracticeAreas } from "@/server/queries/lawyer-profile";
import { requireProfile } from "@/server/queries/profile";
import { getMyConnections } from "@/server/queries/requests";

export const metadata: Metadata = { title: "Connections" };

export default function ConnectionsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Connections />
    </Suspense>
  );
}

async function Connections() {
  const [profile, connections, areas] = await Promise.all([requireProfile(), getMyConnections(), getPracticeAreas()]);
  const isClient = profile.role === "client";

  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        eyebrow={isClient ? "Clients · Connections" : "Practice · Clients"}
        title={isClient ? "Your lawyers" : "Your clients"}
        description={isClient ? "Lawyers you've agreed to share your contact details with." : "Clients who confirmed a connection with you."}
      />
      {connections.length === 0 ? (
        <EmptyState
          art={<ConsentScene className="size-full" />}
          title="No connections yet."
          description={isClient ? "When a lawyer accepts your request and you confirm, they appear here." : "When a client confirms after you accept their request, they appear here."}
        />
      ) : (
        <Reveal on="mount" as="div">
          <DataList label="Connections">
            {connections.map((c) => (
              <DataRow
                key={c.id}
                href={`${routes.connections}/${c.id}`}
                lead={formatDate(c.createdAt)}
                title={c.otherPartyName ?? "Client (consent withdrawn)"}
                meta={areas.find((a) => a.id === c.practiceAreaId)?.name ?? ""}
                trailing={<StatusTag tone={connectionStatusMeta[c.status].tone}>{connectionStatusMeta[c.status].label}</StatusTag>}
              />
            ))}
          </DataList>
        </Reveal>
      )}
    </div>
  );
}
