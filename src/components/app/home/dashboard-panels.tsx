import Link from "next/link";

import { DataList, DataRow } from "@/components/app/data-list";
import { Section } from "@/components/app/section";
import { StatTile } from "@/components/app/stat-tile";
import { StatusTag } from "@/components/app/status-tag";
import { TileGrid } from "@/components/app/tile-grid";
import { ArrowUpRightIcon } from "@/components/marketing/icons";
import { routes } from "@/config/site";
import { formatDate } from "@/lib/format";
import { verificationStatusMeta } from "@/lib/lawyer";
import { inboxStatusMeta, requestStatusMeta, urgencyMeta } from "@/lib/requests";
import type { AdminDashboard, ClientDashboard, DashboardData, LawyerDashboard } from "@/server/queries/dashboard";
import { getPracticeAreas } from "@/server/queries/lawyer-profile";

/** The live part of the dashboard, under the prompt: numbers first, then what needs attention. */
export async function DashboardPanels({ data }: { data: DashboardData }) {
  const areas = new Map((await getPracticeAreas()).map((a) => [a.id, a.name]));
  return (
    <div className="border-b border-ink/10">
      <div className="mx-auto flex max-w-[46rem] flex-col gap-12 border-x border-ink/10 px-4 pt-12 pb-14 sm:px-6">
        {data.kind === "client" ? <ClientPanels data={data} areas={areas} /> : null}
        {data.kind === "lawyer" ? <LawyerPanels data={data} areas={areas} /> : null}
        {data.kind === "admin" ? <AdminPanels data={data} /> : null}
      </div>
    </div>
  );
}

type Areas = Map<string, string>;

function ClientPanels({ data, areas }: { data: ClientDashboard; areas: Areas }) {
  return (
    <>
      <Section index={1} label="At a glance">
        <TileGrid columns={3} className="sm:grid-cols-3">
          <StatTile label="Open requests" value={data.openRequests} href={routes.requests} />
          <StatTile label="Active connections" value={data.activeConnections} href={routes.connections} />
          <StatTile label="Unread messages" value={data.unread} href={routes.connections} featured={data.unread > 0} />
        </TileGrid>
      </Section>
      <Section
        index={2}
        label="Recent requests"
        actions={
          <Link href={routes.newRequest} className="inline-flex h-9 items-center bg-ink px-4 text-sm text-paper outline-none hover:bg-cobalt focus-visible:bg-cobalt">
            Find a lawyer
          </Link>
        }
      >
        {data.recent.length === 0 ? (
          <p className="border-y border-ink/10 py-6 text-sm text-ink/60">
            No requests yet. Describe your matter once and choose up to three verified lawyers. Your details stay private until you decide to connect.
          </p>
        ) : (
          <DataList label="Recent requests">
            {data.recent.map((r) => {
              const meta = requestStatusMeta[r.status];
              return (
                <DataRow
                  key={r.id}
                  href={`${routes.requests}/${r.id}`}
                  lead={formatDate(r.createdAt)}
                  title={areas.get(r.practiceAreaId) ?? "Request"}
                  meta={`${r.recipients.length} lawyer${r.recipients.length === 1 ? "" : "s"} · ${urgencyMeta[r.urgency].label}`}
                  trailing={<StatusTag tone={meta.tone}>{meta.label}</StatusTag>}
                />
              );
            })}
          </DataList>
        )}
      </Section>
    </>
  );
}

function LawyerPanels({ data, areas }: { data: LawyerDashboard; areas: Areas }) {
  if (data.verification !== "verified") {
    const status = data.verification ?? "draft";
    const meta = verificationStatusMeta[status];
    const copy = {
      draft: "Complete your profile and upload your call-to-bar certificate. Verified lawyers appear to clients looking for help in their area.",
      pending: "We're checking your documents. This usually takes one to two working days. We'll email you when it's done.",
      rejected: "Your submission needs changes. Open your profile to see what to fix and send it again.",
      suspended: "Your profile is hidden from clients. Contact support if you think this is a mistake.",
      verified: "",
    }[status];
    return (
      <Section index={1} label="Verification">
        <Link
          href={routes.profile}
          className="group flex flex-col gap-4 bg-white p-6 outline-none transition-colors hover:bg-lime/40 focus-visible:outline-2 focus-visible:outline-cobalt sm:flex-row sm:items-center sm:justify-between"
        >
          <span className="flex flex-col gap-3">
            <StatusTag tone={data.verification ? meta.tone : "outline"} className="self-start">
              {data.verification ? meta.label : "Not started"}
            </StatusTag>
            <span className="max-w-md text-ink/75">{copy}</span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-2 text-ink">
            {status === "pending" ? "View submission" : "Open profile"}
            <ArrowUpRightIcon className="size-4 transition-transform duration-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </span>
        </Link>
      </Section>
    );
  }
  return (
    <>
      <Section index={1} label="At a glance">
        <TileGrid columns={3} className="sm:grid-cols-3">
          <StatTile label="New requests" value={data.newRequests} href={routes.inbox} featured={data.newRequests > 0} />
          <StatTile label="Active clients" value={data.activeClients} href={routes.connections} />
          <StatTile label="Unread" value={data.unread} href={routes.connections} />
        </TileGrid>
      </Section>
      <Section index={2} label="Inbox" actions={<Link href={routes.inbox} className="text-sm text-ink/70 underline-offset-4 hover:text-ink hover:underline">Open inbox</Link>}>
        {data.inbox.length === 0 ? (
          <p className="border-y border-ink/10 py-6 text-sm text-ink/60">No requests waiting. New ones from clients in your areas will appear here.</p>
        ) : (
          <DataList label="Waiting requests">
            {data.inbox.map((i) => {
              const meta = inboxStatusMeta[i.status];
              return (
                <DataRow
                  key={i.recipientId}
                  href={`${routes.inbox}/${i.recipientId}`}
                  lead={formatDate(i.sentAt)}
                  title={areas.get(i.practiceAreaId) ?? "Request"}
                  meta={i.summary}
                  trailing={<StatusTag tone={meta.tone}>{meta.label}</StatusTag>}
                />
              );
            })}
          </DataList>
        )}
      </Section>
    </>
  );
}

function AdminPanels({ data }: { data: AdminDashboard }) {
  return (
    <>
      <Section index={1} label="At a glance">
        <TileGrid columns={2}>
          <StatTile label="Pending verifications" value={data.pending} href={`${routes.adminLawyers}?status=pending`} featured={data.pending > 0} />
          <StatTile label="Library documents" value={data.documents} href={routes.adminLibrary} />
        </TileGrid>
      </Section>
      <Section index={2} label="Ingestion runs">
        {data.runs.length === 0 ? (
          <p className="border-y border-ink/10 py-6 text-sm text-ink/60">No ingestion runs yet. Add documents to data/raw and run the ingestion script.</p>
        ) : (
          <DataList label="Ingestion runs">
            {data.runs.map((r) => (
              <DataRow
                key={r.id}
                lead={formatDate(r.startedAt)}
                title={`${r.documents} documents · ${r.chunks} passages`}
                trailing={<StatusTag tone={r.status === "succeeded" ? "lime" : r.status === "failed" ? "blush" : "sun"}>{r.status}</StatusTag>}
              />
            ))}
          </DataList>
        )}
      </Section>
      <Section index={3} label="Recent admin actions">
        {data.actions.length === 0 ? (
          <p className="border-y border-ink/10 py-6 text-sm text-ink/60">Nothing yet.</p>
        ) : (
          <DataList label="Recent admin actions">
            {data.actions.map((a) => (
              <DataRow key={a.id} lead={formatDate(a.createdAt)} title={a.action.replace(/[._]/g, " ")} meta={a.target} />
            ))}
          </DataList>
        )}
      </Section>
    </>
  );
}
