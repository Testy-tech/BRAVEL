"use server";
import { z } from "zod";
import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireProfile,requirePlatformAdmin } from "@/server/queries/profile";
export async function submitReport(input:unknown) {
 await requireProfile();const parsed=z.object({targetUser:z.uuid().optional(),message:z.uuid().optional(),reason:z.string().trim().min(10).max(2000)}).refine(v=>Boolean(v.targetUser)!==Boolean(v.message)).safeParse(input);
 if(!parsed.success)return {error:"Give a reason of 10–2,000 characters."};
 const db=await createClient();const r=await db.rpc("submit_report",{p_target_user:parsed.data.targetUser ?? undefined,p_message:parsed.data.message ?? undefined,p_reason:parsed.data.reason});
 return r.error?{error:"Could not submit this report. Check access and try again later."}:{success:true};
}
export async function moderateReport(input:unknown) {
 await requirePlatformAdmin();const p=z.object({id:z.uuid(),status:z.enum(["reviewed","dismissed","actioned"]),block:z.boolean(),reason:z.string().trim().min(10).max(1000)}).safeParse(input);
 if(!p.success)return {error:"Enter a decision and a reason of at least 10 characters."};
 const db=await createClient();const r=await db.rpc("moderate_report",{p_report:p.data.id,p_status:p.data.status,p_block:p.data.block,p_reason:p.data.reason});
 if(r.error)return {error:"Could not apply this decision."}; refresh();return {success:true};
}
