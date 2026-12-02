import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/app/page-header";
import { RequestWizard } from "@/components/requests/request-wizard";
import { Skeleton } from "@/components/ui/skeleton";
import { jurisdictionSelectGroups } from "@/lib/jurisdictions";
import { getChat } from "@/server/queries/chats";
import { getPublicLawyer } from "@/server/queries/directory";
import { getActiveJurisdictions } from "@/server/queries/jurisdictions";
import { getPracticeAreas } from "@/server/queries/lawyer-profile";
import { requireProfile } from "@/server/queries/profile";

export const metadata: Metadata = { title: "Find a lawyer for your matter" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function NewRequestPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        eyebrow="Clients · New request"
        title="Find a lawyer for your matter"
        description="Describe what's happening, choose up to three verified lawyers, and we'll send them your summary without your name or contact details."
      />
      <Suspense fallback={<Skeleton className="h-[32rem] w-full" />}>
        <Wizard searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Wizard({ searchParams }: { searchParams: SearchParams }) {
  const [params, profile, jurisdictions, practiceAreas] = await Promise.all([searchParams, requireProfile(), getActiveJurisdictions(), getPracticeAreas()]);
  const lawyerParam = Array.isArray(params.lawyer) ? params.lawyer[0] : params.lawyer;
  const lawyer = lawyerParam && UUID.test(lawyerParam) ? await getPublicLawyer(lawyerParam) : null;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const areaParam = one(params.area);
  const jurisdictionParam = one(params.jurisdiction);
  const chatParam = one(params.chat);

  // ?area= takes an id or a slug (from the Ask handoff); ?jurisdiction= must be an active one.
  const practiceAreaId =
    practiceAreas.find((a) => a.id === areaParam || a.slug === areaParam)?.id ?? (lawyer?.practiceAreaIds.length === 1 ? lawyer.practiceAreaIds[0] : "") ?? "";
  const jurisdictionId =
    jurisdictions.find((j) => j.id === jurisdictionParam)?.id ?? profile.defaultJurisdictionId ?? jurisdictions[0]?.id ?? "";
  // Only the client's own Ask conversation can be offered (RLS returns no row otherwise).
  const sourceChatId = chatParam && UUID.test(chatParam) ? ((await getChat(chatParam))?.mode === "client_qa" ? chatParam : null) : null;

  return (
    <RequestWizard
      jurisdictionGroups={jurisdictionSelectGroups(jurisdictions)}
      practiceAreas={practiceAreas.map((a) => ({ value: a.id, label: a.name }))}
      defaults={{ jurisdictionId, practiceAreaId }}
      preselect={lawyer ? { id: lawyer.id, name: lawyer.name } : null}
      sourceChatId={sourceChatId}
    />
  );
}
