import { Suspense } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/app/page-header";
import { Section } from "@/components/app/section";
import { createClient } from "@/lib/supabase/server";
import { requireToolsUser } from "@/server/queries/tools";
import { getActiveJurisdictions } from "@/server/queries/jurisdictions";
import { getPracticeAreas } from "@/server/queries/lawyer-profile";
import { formatJurisdictionLabel } from "@/lib/jurisdictions";
export const metadata = { title: "Drafting templates" };
type Params = Promise<{ jurisdiction?: string; area?: string }>;
export default function TemplatesPage({ searchParams }: { searchParams: Params }) { return <div className="flex flex-col gap-10"><PageHeader eyebrow="Lawyer tools" title="Drafting templates" description="Jurisdiction-specific starting points. Review every draft before use." /><Suspense fallback={<p>Loading templates…</p>}><Content searchParams={searchParams} /></Suspense></div>; }
async function Content({ searchParams }: { searchParams: Params }) {
  const profile = await requireToolsUser();
  const [params, jurisdictions, areas, db] = await Promise.all([searchParams, getActiveJurisdictions(), getPracticeAreas(), createClient()]);
  const jurisdiction = jurisdictions.find(j => j.id === params.jurisdiction)?.id ?? profile.defaultJurisdictionId ?? "";
  const area = areas.find(a => a.id === params.area)?.id;
  let query = db.from("templates").select("*").eq("is_active", true).order("title");
  if (jurisdiction) query = query.eq("jurisdiction_id", jurisdiction);
  if (area) query = query.eq("practice_area_id", area);
  const [{ data: templates, error }, { data: drafts }] = await Promise.all([query, db.from("drafts").select("id, template_id, created_at, templates(title)").order("created_at", { ascending: false }).limit(50)]);
  if (error) throw new Error("Could not load templates.");
  return <><form className="flex flex-wrap items-end gap-4"><label className="flex flex-col gap-2">Jurisdiction<select name="jurisdiction" defaultValue={jurisdiction} className="border border-ink/20 bg-white p-3">{jurisdictions.map(j => <option key={j.id} value={j.id}>{formatJurisdictionLabel(jurisdictions, j.id)}</option>)}</select></label><label className="flex flex-col gap-2">Practice area<select name="area" defaultValue={area ?? ""} className="border border-ink/20 bg-white p-3"><option value="">All areas</option>{areas.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label><button className="h-12 bg-ink px-6 text-paper">Filter</button></form>
    <Section index={1} label="Templates"><div className="grid gap-px bg-ink/10 sm:grid-cols-2">{templates?.map(t => <Link key={t.id} href={`/templates/${t.id}`} className="flex flex-col gap-3 bg-paper p-6 hover:bg-white"><h2 className="text-2xl tracking-tight">{t.title}</h2><p>{t.description}</p><p className="text-sm text-ink/65">{t.source_note}</p></Link>)}</div>{!templates?.length ? <p>No templates are available for this jurisdiction yet.</p> : null}</Section>
    <Section index={2} label="Saved drafts"><ul className="divide-y divide-ink/10">{drafts?.map(d => <li className="flex flex-wrap justify-between gap-3 py-4" key={d.id}><Link className="link-underline" href={`/templates/${d.template_id}?draft=${d.id}`}>{d.templates?.title ?? "Draft"}</Link><a className="link-underline" href={`/api/drafts/${d.id}/export`}>Download .docx</a></li>)}</ul>{!drafts?.length ? <p>Your saved drafts will appear here.</p> : null}</Section></>;
}
