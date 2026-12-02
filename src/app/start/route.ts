import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { routes } from "@/config/site";
import { createClient } from "@/lib/supabase/server";

const query = z.object({
  role: z.enum(["client", "lawyer"]).catch("client"),
  q: z.string().trim().max(2000).catch(""),
});

/**
 * GET /start?role=&q=: where the landing page prompt goes.
 * Signed in: straight to Ask (clients) or Research (lawyers) with the question.
 * Signed out: to sign-up with the chosen role (the question is not kept).
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const { role, q } = query.parse(Object.fromEntries(request.nextUrl.searchParams));
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const url = request.nextUrl.clone();
  url.search = "";
  if (!user) {
    url.pathname = routes.signUp;
    url.searchParams.set("role", role);
    return NextResponse.redirect(url);
  }
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  url.pathname = profile?.role === "client" ? routes.ask : profile ? routes.research : routes.dashboard;
  if (q.length >= 3 && profile) url.searchParams.set("q", q);
  return NextResponse.redirect(url);
}
