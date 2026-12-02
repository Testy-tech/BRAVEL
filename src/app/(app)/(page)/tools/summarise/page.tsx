import { Suspense } from "react";
import { PageHeader } from "@/components/app/page-header";
import { SourceCredit } from "@/components/legal/source-credit";
import { Section } from "@/components/app/section";
import { SummaryForm, SummaryContent } from "@/components/tools/summary-form";
import { JurisdictionBadge } from "@/components/jurisdiction/jurisdiction-badge";
import { createClient } from "@/lib/supabase/server";
import { requireToolsUser } from "@/server/queries/tools";
import { getActiveJurisdictions } from "@/server/queries/jurisdictions";
import { formatJurisdictionLabel } from "@/lib/jurisdictions";
import { caseSummarySchema } from "@/lib/tools/summary";
export const metadata = { title: "Case summariser" };
export default function SummarisePage() { return <div className="flex flex-col gap-10"><PageHeader eyebrow="Lawyer tools" title="Case summariser" description="A structured reading aid with paragraph references checked against the judgment." /><Suspense fallback={<p>Loading judgments…</p>}><Content /></Suspense></div>; }
async function Content() {
  const profile = await requireToolsUser(); const db = await createClient(); const jurisdictions = await getActiveJurisdictions();
  const [{ data: documents, error }, { data: summaries }] = await Promise.all([db.from("legal_documents").select("id, title, jurisdiction_id").eq("doc_type", "case").order("title"), db.from("case_summaries").select("*").order("created_at", { ascending: false }).limit(50)]);
  if (error) throw new Error("Could not load judgments.");
  return <><Section index={1} label="New summary"><SummaryForm jurisdictions={jurisdictions.map(j => ({ id: j.id, name: formatJurisdictionLabel(jurisdictions, j.id) ?? j.name }))} documents={documents ?? []} defaultJurisdiction={profile.defaultJurisdictionId ?? jurisdictions[0]?.id ?? ""} /></Section><Section index={2} label="Saved summaries">{summaries?.map(s => { const parsed = caseSummarySchema.safeParse(s.summary); return parsed.success ? <details key={s.id} className="border-b py-5"><summary className="cursor-pointer text-xl">{s.title}</summary><div className="mt-5 space-y-5"><JurisdictionBadge static label={formatJurisdictionLabel(jurisdictions, s.jurisdiction_id)} /><SourceCredit sourceName={s.source_note} licence="See source terms; verify before reuse" /><SummaryContent summary={parsed.data} /></div></details> : null; })}{!summaries?.length ? <p>No saved summaries yet.</p> : null}</Section></>;
}
