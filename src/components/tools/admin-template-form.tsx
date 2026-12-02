"use client";
import { useState, useTransition } from "react";
import { saveTemplate } from "@/server/actions/templates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Tables } from "@/types/database";
type Props = { templates: Tables<"templates">[]; jurisdictions: { id: string; name: string }[]; areas: { id: string; name: string }[] };
export function AdminTemplateForm({ templates, jurisdictions, areas }: Props) {
  const [selected, setSelected] = useState("");
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();
  const t = templates.find(t => t.id === selected);
  return <div className="flex max-w-3xl flex-col gap-6"><label>Edit template<select className="mt-2 block w-full border bg-white p-3" value={selected} onChange={e => setSelected(e.target.value)}><option value="">Create a template</option>{templates.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}</select></label>
    <form key={selected} className="flex flex-col gap-5" onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); start(async () => { let fields: unknown; try { fields = JSON.parse(String(f.get("fields"))); } catch { setMessage("Fields must be valid JSON."); return; } const result = await saveTemplate({ ...(t ? { id: t.id } : {}), title: f.get("title"), slug: f.get("slug"), description: f.get("description"), body: f.get("body"), source_note: f.get("source_note"), jurisdiction_id: f.get("jurisdiction_id"), practice_area_id: f.get("practice_area_id"), fields, is_active: f.get("is_active") === "on" }); setMessage(result.error ?? "Template saved."); }); }}>
      {(["title", "slug", "description", "source_note"] as const).map(key => <label key={key} className="flex flex-col gap-2">{key.replaceAll("_", " ")}<Input name={key} defaultValue={t?.[key] ?? ""} required={key !== "description"} /></label>)}
      <label>Jurisdiction<select name="jurisdiction_id" defaultValue={t?.jurisdiction_id} className="mt-2 block w-full border bg-white p-3">{jurisdictions.map(j => <option key={j.id} value={j.id}>{j.name}</option>)}</select></label>
      <label>Practice area<select name="practice_area_id" defaultValue={t?.practice_area_id} className="mt-2 block w-full border bg-white p-3">{areas.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
      <label className="flex flex-col gap-2">Body (Markdown with {"{{field}}"} placeholders)<Textarea name="body" rows={12} defaultValue={t?.body ?? ""} required /></label>
      <label className="flex flex-col gap-2">Fields (JSON: key, label, type, required)<Textarea name="fields" rows={6} defaultValue={JSON.stringify(t?.fields ?? [{ key: "party", label: "Party", type: "text", required: true }], null, 2)} required /></label>
      <label><input type="checkbox" name="is_active" defaultChecked={t?.is_active ?? true} /> Available to lawyers</label><Button disabled={pending}>{pending ? "Saving…" : "Save template"}</Button><p role="status">{message}</p>
    </form></div>;
}
