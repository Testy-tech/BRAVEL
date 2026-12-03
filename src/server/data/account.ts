import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/** Paginate every collection: Supabase's default row limit must not silently truncate exports. */
async function collect<T>(read: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += 500) { const { data, error } = await read(from, from + 499); if (error) throw new Error("Could not collect account data."); rows.push(...(data ?? [])); if ((data?.length ?? 0) < 500) return rows; }
}
export async function accountExport(userId: string, email: string) {
  const db = await createClient();
  const admin = createAdminClient();
  const own = async (table: "profiles" | "lawyer_profiles") => { const r = await db.from(table).select("*").eq("id", userId).maybeSingle(); if (r.error) throw new Error("Could not export profile."); return r.data; };
  const chats = await collect((a,b) => db.from("chats").select("*").eq("user_id",userId).order("id").range(a,b));
  const chatMessages = [];
  for (const chat of chats) chatMessages.push(...await collect((a,b)=>db.from("chat_messages").select("*").eq("chat_id",chat.id).order("id").range(a,b)));
  const requests = await collect((a,b)=>db.from("matter_requests").select("*").eq("client_id",userId).order("id").range(a,b));
  const recipients = [];
  for (const request of requests) recipients.push(...await collect((a,b)=>db.from("request_recipients").select("*").eq("request_id",request.id).order("id").range(a,b)));
  const connections = await db.rpc("my_connections"); if (connections.error) throw new Error("Could not export connections.");
  const messages = [];
  for (const connection of connections.data ?? []) messages.push(...await collect((a,b)=>db.from("messages").select("*").eq("connection_id",connection.id).order("id").range(a,b)));
  // Include own sent messages even where consent withdrawal hides the rest of the thread.
  const ownMessages = await collect((a,b)=>admin.from("messages").select("*").eq("sender_id",userId).order("id").range(a,b));
  const storage = await accountFiles(userId, false);
  const files = [];
  for (const f of storage) { const { data, error } = await admin.storage.from(f.bucket).createSignedUrl(f.path,3600); if (error) throw new Error("Could not export files."); files.push({ ...f, downloadUrl: data.signedUrl, expiresInSeconds: 3600 }); }
  return {
    exportedAt: new Date().toISOString(), email,
    profile: await own("profiles"), lawyerProfile: await own("lawyer_profiles"), chats, chatMessages, requests, recipients,
    consents: await collect((a,b)=>db.from("consents").select("*").eq("client_id",userId).order("id").range(a,b)),
    connections: connections.data, messages: [...new Map([...messages,...ownMessages].map(m=>[m.id,m])).values()],
    drafts: await collect((a,b)=>db.from("drafts").select("*").eq("user_id",userId).order("id").range(a,b)),
    summaries: await collect((a,b)=>db.from("case_summaries").select("*").eq("user_id",userId).order("id").range(a,b)),
    notifications: await collect((a,b)=>db.from("notifications").select("*").eq("user_id",userId).order("id").range(a,b)),
    preferences: await collect((a,b)=>db.from("notification_preferences").select("*").eq("user_id",userId).order("user_id").range(a,b)),
    reports: await collect((a,b)=>db.from("reports").select("*").eq("reporter_id",userId).order("id").range(a,b)),
    aiUsage: await collect((a,b)=>db.from("ai_usage").select("*").eq("user_id",userId).order("id").range(a,b)),
    lawyerJurisdictions: await collect((a,b)=>db.from("lawyer_jurisdictions").select("*").eq("lawyer_id",userId).order("jurisdiction_id").range(a,b)),
    lawyerPracticeAreas: await collect((a,b)=>db.from("lawyer_practice_areas").select("*").eq("lawyer_id",userId).order("practice_area_id").range(a,b)),
    verificationDocuments: await collect((a,b)=>db.from("verification_documents").select("*").eq("lawyer_id",userId).order("id").range(a,b)),
    files,
  };
}
export async function accountFiles(userId: string, includeWholeThreads: boolean) {
  const admin = createAdminClient();
  const folders: { bucket: string; path: string }[] = [{ bucket: "lawyer-photos", path: userId }, { bucket: "verification-docs", path: userId }];
  const connections = await collect((a,b)=>admin.from("connections").select("id").or(`client_id.eq.${userId},lawyer_id.eq.${userId}`).order("id").range(a,b));
  if (includeWholeThreads) folders.push(...connections.map(c=>({ bucket:"message-attachments",path:c.id })));
  const files: { bucket: string; path: string }[] = [];
  for (let i=0;i<folders.length;i++) {
    const folder=folders[i];
    for (let offset=0;;offset+=100) {
      const {data,error}=await admin.storage.from(folder.bucket).list(folder.path,{limit:100,offset,sortBy:{column:"name",order:"asc"}});
      if(error) throw new Error("Could not inspect account files.");
      for(const item of data ?? []) { const entry={bucket:folder.bucket,path:`${folder.path}/${item.name}`}; if(item.id) files.push(entry); else folders.push(entry); }
      if((data?.length ?? 0)<100) break;
    }
  }
  if (!includeWholeThreads) {
    const ownMessages=await collect((a,b)=>admin.from("messages").select("attachment_path").eq("sender_id",userId).not("attachment_path","is",null).order("id").range(a,b));
    for(const m of ownMessages) if(m.attachment_path) files.push({bucket:"message-attachments",path:m.attachment_path});
  }
  return [...new Map(files.map(f=>[`${f.bucket}/${f.path}`,f])).values()];
}
