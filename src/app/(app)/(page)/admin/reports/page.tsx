import { Suspense } from "react";
import { PageHeader } from "@/components/app/page-header";
import { ReportReview } from "@/components/moderation/report-review";
import { createClient } from "@/lib/supabase/server";
import { requirePlatformAdmin } from "@/server/queries/profile";
export default function ReportsPage(){return <div className="flex flex-col gap-8"><PageHeader eyebrow="Admin" title="Reports" description="Review reported profiles and messages. Blocking immediately prevents messaging and matching."/><Suspense fallback={<p>Loading reports…</p>}><Content/></Suspense></div>;}
async function Content(){await requirePlatformAdmin();const db=await createClient();const {data,error}=await db.from("reports").select("*").order("created_at",{ascending:false}).limit(100);if(error)throw new Error("Could not load reports.");return <div className="space-y-6">{data.map(r=><article key={r.id} className="border border-ink/15 bg-white p-6"><p className="eyebrow">{r.status} · {r.target_message_id?"Message":"Profile"}</p><p className="my-4 whitespace-pre-wrap">{r.reason}</p><p className="text-xs">Target: {r.target_user_id ?? "Deleted user"}</p><ReportReview id={r.id}/></article>)}{!data.length?<p>No reports yet.</p>:null}</div>;}
