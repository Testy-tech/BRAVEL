"use server";
import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { draftSchema, renderTemplate, templateFieldsSchema, templateSchema, validateValues } from "@/lib/tools/templates";
import { requirePlatformAdmin } from "@/server/queries/profile";
import { requireToolsUser } from "@/server/queries/tools";

export async function saveTemplate(input: unknown) {
  await requirePlatformAdmin();
  const parsed = templateSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the template." };
  const db = await createClient();
  const { error } = await db.from("templates").upsert(parsed.data);
  if (error) return { error: "Could not save. Check that the slug is unique." };
  refresh();
  return { success: true };
}
export async function saveDraft(input: unknown) {
  const profile = await requireToolsUser();
  const parsed = draftSchema.safeParse(input);
  if (!parsed.success) return { error: "Please check the fields." };
  const db = await createClient();
  const { data: template } = await db.from("templates").select("*").eq("id", parsed.data.templateId).eq("is_active", true).single();
  if (!template) return { error: "This template is no longer available." };
  const fields = templateFieldsSchema.safeParse(template.fields);
  if (!fields.success) return { error: "This template needs an administrator's attention." };
  const issue = validateValues(fields.data, parsed.data.values);
  if (issue) return { error: issue };
  const content = renderTemplate(template.body, parsed.data.values);
  if (content.length > 60000) return { error: "This draft is too long." };
  const { data, error } = await db.from("drafts").insert({ user_id: profile.id, template_id: template.id, jurisdiction_id: template.jurisdiction_id, values: parsed.data.values, content }).select("id").single();
  if (error || !data) return { error: "Could not save your draft." };
  return { id: data.id };
}
