import { createClient } from "@/lib/supabase/server";
import { accountExport } from "@/server/data/account";
export async function GET() {
  const db=await createClient(); const {data:{user}}=await db.auth.getUser();
  if(!user) return Response.json({error:"Sign in first."},{status:401});
  try { return Response.json(await accountExport(user.id,user.email ?? ""),{headers:{"Content-Disposition":"attachment; filename=account-data.json","Cache-Control":"private, no-store"}}); }
  catch { return Response.json({error:"Could not prepare a complete export. Please try again."},{status:503}); }
}
