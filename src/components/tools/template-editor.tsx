"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { JurisdictionBadge } from "@/components/jurisdiction/jurisdiction-badge";
import { renderTemplate, type TemplateField } from "@/lib/tools/templates";
import { saveDraft } from "@/server/actions/templates";

type Props = { template: { id: string; title: string; body: string; source_note: string }; fields: TemplateField[]; jurisdiction: string; initialValues?: Record<string, string> };
export function TemplateEditor({ template, fields, jurisdiction, initialValues = {} }: Props) {
  const [values, setValues] = useState(initialValues);
  const [saved, setSaved] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();
  const content = renderTemplate(template.body, values);
  return <div className="grid gap-8 lg:grid-cols-2">
    <form className="flex flex-col gap-5 print:hidden" onSubmit={e => { e.preventDefault(); start(async () => { const r = await saveDraft({ templateId: template.id, values }); if (r.error) setMessage(r.error); else { setSaved(r.id ?? null); setMessage("Draft saved."); } }); }}>
      <p className="eyebrow">[01] Fill the template</p>
      {fields.map(f => <div key={f.key} className="flex flex-col gap-2"><label htmlFor={`field-${f.key}`} className="eyebrow">{f.label}{f.required ? " *" : ""}</label>
        {f.type === "textarea" ? <Textarea id={`field-${f.key}`} required={f.required} rows={6} maxLength={3000} value={values[f.key] ?? ""} onChange={e => { setSaved(null); setValues({ ...values, [f.key]: e.target.value }); }} /> : <Input id={`field-${f.key}`} type={f.type} required={f.required} maxLength={3000} value={values[f.key] ?? ""} onChange={e => { setSaved(null); setValues({ ...values, [f.key]: e.target.value }); }} />}
      </div>)}
      <div className="flex flex-wrap gap-3"><Button disabled={pending} type="submit">{pending ? "Saving…" : "Save draft"}</Button><Button type="button" variant="outline" onClick={() => window.print()}>Print</Button>{saved ? <a className="link-underline self-center" href={`/api/drafts/${saved}/export`}>Download Word document</a> : null}</div>
      <p role="status">{message}</p>
    </form>
    <section aria-label="Draft preview" className="draft-print border border-ink/15 bg-white p-6"><p className="eyebrow mb-4">[02] Preview</p><JurisdictionBadge label={jurisdiction} static /><p className="my-4 border-l-2 border-cobalt pl-3 text-sm">{template.source_note}</p><div className="whitespace-pre-wrap text-sm leading-relaxed">{content}</div></section>
  </div>;
}
