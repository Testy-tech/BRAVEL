import { z } from "zod";

export const templateFieldSchema = z.object({
  key: z.string().regex(/^[a-z][a-z0-9_]{0,39}$/), label: z.string().trim().min(1).max(100),
  type: z.enum(["text", "textarea", "date", "number"]), required: z.boolean(),
});
export const templateFieldsSchema = z.array(templateFieldSchema).max(40).refine(fields => new Set(fields.map(f => f.key)).size === fields.length, "Field keys must be unique.");
export type TemplateField = z.infer<typeof templateFieldSchema>;
export const templateSchema = z.object({
  id: z.uuid().optional(), jurisdiction_id: z.uuid(), practice_area_id: z.uuid(),
  title: z.string().trim().min(1).max(200), slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(150),
  description: z.string().max(2000), body: z.string().min(1).max(30000), fields: templateFieldsSchema,
  source_note: z.string().trim().min(1).max(2000), is_active: z.boolean(),
}).refine(t => [...t.body.matchAll(/\{\{([a-z][a-z0-9_]*)\}\}/g)].every(m => t.fields.some(f => f.key === m[1])), "Every placeholder needs a field.");
export const draftSchema = z.object({ templateId: z.uuid(), values: z.record(z.string().max(40), z.string().max(3000)).refine(v => Object.keys(v).length <= 40) });
export function renderTemplate(body: string, values: Record<string, string>): string {
  return body.replace(/\{\{([a-z][a-z0-9_]*)\}\}/g, (token, key: string) => values[key]?.trim() || token);
}
export function validateValues(fields: TemplateField[], values: Record<string, string>): string | null {
  if (Object.keys(values).some(key => !fields.some(f => f.key === key))) return "Unknown template field.";
  for (const f of fields) {
    const v = values[f.key]?.trim() ?? "";
    if (f.required && !v) return `Enter ${f.label.toLowerCase()}.`;
    if (v && f.type === "number" && !Number.isFinite(Number(v))) return `${f.label} must be a number.`;
    if (v && f.type === "date" && !z.iso.date().safeParse(v).success) return `${f.label} must be a valid date.`;
  }
  return null;
}
