import { authorisedCron } from "@/lib/cron";
import { createAdminClient } from "@/lib/supabase/admin";
export async function POST(request: Request) {
 if(!authorisedCron(request))return Response.json({error:"Not allowed."},{status:401});
 const {data,error}=await createAdminClient().rpc("retain_requests");
 if(error)return Response.json({error:"Retention failed."},{status:500});
 return Response.json({removedRequests:data});
}
