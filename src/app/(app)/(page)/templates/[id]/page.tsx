import { Suspense } from "react";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PageHeader } from "@/components/app/page-header";
import { TemplateEditor } from "@/components/tools/template-editor";
import { createClient } from "@/lib/supabase/server";
import { templateFieldsSchema } from "@/lib/tools/templates";
import { formatJurisdictionLabel } from "@/lib/jurisdictions";
import { getActiveJurisdictions } from "@/server/queries/jurisdictions";
import { requireToolsUser } from "@/server/queries/tools";
type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ draft?: string }> };
export default function TemplatePage(props: Props) { return <Suspense fallback={<p>Loading template…</p>}><Content {...props} /></Suspense>; }
async function Content({ params, searchParams }: Props) {
  await requireToolsUser();
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const db = await createClient();
  const { data: template } = await db.from("templates").select("*").eq("id", id.data).single();
  if (!template) notFound();
  const fields = templateFieldsSchema.parse(template.fields);
  const draftId = z.uuid().safeParse((await searchParams).draft);
  const draft = draftId.success ? (await db.from("drafts").select("values").eq("id", draftId.data).eq("template_id", id.data).maybeSingle()).data : null;
  const values = z.record(z.string(), z.string()).safeParse(draft?.values);
  const jurisdiction = formatJurisdictionLabel(await getActiveJurisdictions(), template.jurisdiction_id) ?? "Unknown jurisdiction";
  return <div className="flex flex-col gap-8"><PageHeader eyebrow="Lawyer tools · Draft" title={template.title} description={template.description} /><TemplateEditor template={template} fields={fields} jurisdiction={jurisdiction} initialValues={values.success ? values.data : {}} /></div>;
}
