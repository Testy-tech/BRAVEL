import { Suspense } from "react";
import { PageHeader } from "@/components/app/page-header";
import { AdminTemplateForm } from "@/components/tools/admin-template-form";
import { requirePlatformAdmin } from "@/server/queries/profile";
import { createClient } from "@/lib/supabase/server";
import { getActiveJurisdictions } from "@/server/queries/jurisdictions";
import { getPracticeAreas } from "@/server/queries/lawyer-profile";
export default function AdminTemplatesPage() { return <div className="flex flex-col gap-8"><PageHeader eyebrow="Admin" title="Templates" description="Publish reviewed templates with explicit jurisdiction and source notes." /><Suspense fallback={<p>Loading…</p>}><Content /></Suspense></div>; }
async function Content() { await requirePlatformAdmin(); const db = await createClient(); const [{ data, error }, jurisdictions, areas] = await Promise.all([db.from("templates").select("*").order("title"), getActiveJurisdictions(), getPracticeAreas()]); if (error) throw new Error("Could not load templates."); return <AdminTemplateForm templates={data ?? []} jurisdictions={jurisdictions} areas={areas} />; }
