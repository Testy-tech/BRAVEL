"use server";
import { z } from "zod";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { accountFiles } from "@/server/data/account";
export async function deleteAccount(input: unknown): Promise<{error:string}> {
  const parsed=z.object({email:z.email(),confirm:z.literal(true)}).safeParse(input);
  if(!parsed.success) return {error:"Type your email and confirm deletion."};
  const db=await createClient(); const {data:{user}}=await db.auth.getUser();
  if(!user || user.email?.toLowerCase()!==parsed.data.email.toLowerCase()) return {error:"The email must match your signed-in account."};
  const admin=createAdminClient();
  try {
    const {error:blockError}=await admin.from("profiles").update({is_blocked:true}).eq("id",user.id);
    if(blockError) throw new Error("Could not restrict writes.");
    const files=await accountFiles(user.id,true);
    for(const bucket of new Set(files.map(f=>f.bucket))) {
      const paths=files.filter(f=>f.bucket===bucket).map(f=>f.path);
      for(let i=0;i<paths.length;i+=100) { const {error}=await admin.storage.from(bucket).remove(paths.slice(i,i+100)); if(error) throw new Error("Could not remove files."); }
    }
    const {error}=await admin.rpc("erase_account_data",{p_user:user.id}); if(error) throw error;
    const deleted=await admin.auth.admin.deleteUser(user.id); if(deleted.error) throw deleted.error;
  } catch { return {error:"Deletion could not finish. Your account is restricted while deletion is pending. Retry here to complete it."}; }
  await db.auth.signOut(); redirect("/sign-in");
}
