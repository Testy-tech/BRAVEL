"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { SourceCredit } from "@/components/legal/source-credit";
import { aiDisclaimer } from "@/config/ai";
import { summariseCase } from "@/server/actions/summarise";
import type { CaseSummary } from "@/lib/tools/summary";
import { JurisdictionBadge } from "@/components/jurisdiction/jurisdiction-badge";
export function SummaryContent({ summary }: { summary: CaseSummary }) {
  return <div className="flex flex-col gap-5"><dl><dt className="eyebrow">Parties</dt><dd>{summary.parties}</dd><dt className="eyebrow mt-3">Court / date</dt><dd>{summary.court} · {summary.date}</dd></dl>{(["issues", "holding", "ratio", "keyParagraphs", "statutesCited"] as const).map(key => <section key={key}><h3 className="eyebrow">{key.replace(/([A-Z])/g, " $1")}</h3><ul className="mt-2 space-y-2">{summary[key].map((f,i) => <li key={i}>{f.text} <span className="font-mono text-xs text-cobalt">[paragraphs {f.references.join(", ")}]</span></li>)}</ul>{!summary[key].length ? <p className="text-sm text-ink/65">Not established by the checked references.</p> : null}</section>)}<p className="text-xs">{aiDisclaimer}</p></div>;
}
export function SummaryForm({ jurisdictions, documents, defaultJurisdiction }: { jurisdictions: { id: string; name: string }[]; documents: { id: string; title: string; jurisdiction_id: string }[]; defaultJurisdiction: string }) {
  const [jurisdiction, setJurisdiction] = useState(defaultJurisdiction);
  const [result, setResult] = useState<Awaited<ReturnType<typeof summariseCase>> | null>(null);
  const [pending, start] = useTransition();
  return <div className="grid gap-8 lg:grid-cols-2"><form className="flex flex-col gap-5" onSubmit={e => { e.preventDefault(); const form = new FormData(e.currentTarget); setResult(null); start(async () => { setResult(await summariseCase(form)); }); }}>
    <label>Jurisdiction<select className="mt-2 block w-full border bg-white p-3" name="jurisdiction" value={jurisdiction} onChange={e => { setResult(null); setJurisdiction(e.target.value); }}>{jurisdictions.map(j => <option key={j.id} value={j.id}>{j.name}</option>)}</select></label>
    <label>Library judgment<select key={jurisdiction} className="mt-2 block w-full border bg-white p-3" name="document"><option value="">Upload a PDF instead</option>{documents.filter(d => d.jurisdiction_id === jurisdiction).map(d => <option key={d.id} value={d.id}>{d.title}</option>)}</select></label>
    <label>PDF (text, numbered paragraphs, up to 10 MB)<input className="mt-2 block w-full border bg-white p-3" name="pdf" type="file" accept="application/pdf" /></label>
    <p className="text-sm text-ink/70">We attempt to remove personal details before sending text to AI. This can miss names: remove sensitive details yourself before uploading. PDFs are processed in memory and are not stored.</p>
    <label className="flex gap-2"><input name="save" type="checkbox" /> Save the anonymised summary in my account</label>
    <Button disabled={pending}>{pending ? "Checking judgment…" : "Summarise judgment"}</Button>
    {result && "error" in result ? <p role="alert">{result.error}</p> : null}
  </form>{result && "summary" in result ? <section aria-label="Case summary" className="space-y-5 border bg-white p-6"><JurisdictionBadge static label={jurisdictions.find(j => j.id === jurisdiction)?.name ?? null} /><SourceCredit sourceName={result.sourceNote} licence="See source terms; verify before reuse" /><SummaryContent summary={result.summary} /><p role="status">{result.saved ? "Summary saved." : "Preview only. This summary has not been saved."}</p></section> : null}</div>;
}
