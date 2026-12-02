import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { draftDocument } from "@/lib/tools/docx";
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return Response.json({ error: "Sign in first." }, { status: 401 });
  const { data: profile } = await db.from("profiles").select("role").eq("id", user.id).single();
  if (!profile || !["lawyer", "firm_admin", "platform_admin"].includes(profile.role)) return new Response(null, { status: 403 });
  const parsed = z.uuid().safeParse((await params).id);
  if (!parsed.success) return new Response(null, { status: 404 });
  const { data } = await db.from("drafts").select("content, jurisdiction_id, templates(source_note)").eq("id", parsed.data).eq("user_id", user.id).single();
  if (!data) return new Response(null, { status: 404 });
  const { data: j } = await db.from("jurisdictions").select("name, code").eq("id", data.jurisdiction_id).single();
  const buffer = await draftDocument(data.content, j ? `${j.name} (${j.code})` : data.jurisdiction_id, data.templates?.source_note ?? "Review before use.");
  return new Response(new Uint8Array(buffer), { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "Content-Disposition": `attachment; filename="draft-${parsed.data}.docx"`, "Cache-Control": "private, no-store" } });
}
