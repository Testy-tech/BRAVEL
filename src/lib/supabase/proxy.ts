import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import { takeRateLimit } from "@/lib/rate-limit";
import type { Database } from "@/types/database";
import { adminRoutes, guestOnlyRoutes, publicRoutes, roleRoutes, routes } from "@/config/site";
import { getSupabaseAnonKey, getSupabaseUrl } from "@/lib/supabase/env";

function matches(pathname: string, list: readonly string[]): boolean {
  return list.some(
    (route) => pathname === route || (route !== "/" && pathname.startsWith(`${route}/`)),
  );
}

/**
 * Refreshes the Supabase session cookie on every request and applies route protection.
 * Every route is protected unless it is listed in `publicRoutes` (default-deny):
 * - signed out + protected route  -> /sign-in?next=<path>
 * - signed in + sign-in/sign-up   -> /dashboard
 * - signed in + onboarding not completed + protected route (other than /onboarding) -> /onboarding
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(getSupabaseUrl(), getSupabaseAnonKey(), {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // Do not run code between createServerClient and getUser(): it refreshes the session.
  // getUser() verifies the token with Supabase Auth (unlike getSession()).
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname, search } = request.nextUrl;

  /** Redirect while keeping any refreshed auth cookies and no-cache headers. */
  const redirectTo = (url: URL) => {
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    for (const key of ["cache-control", "expires", "pragma"]) {
      const value = response.headers.get(key);
      if (value) redirect.headers.set(key, value);
    }
    return redirect;
  };

  const isProtected = !matches(pathname, publicRoutes);

  if (!user) {
    // API routes answer with JSON, not a redirect to the sign-in page.
    if (pathname.startsWith("/api/") && isProtected) {
      return NextResponse.json({ error: "Not signed in." }, { status: 401 });
    }
    if (isProtected) {
      const url = new URL(routes.signIn, request.url);
      url.searchParams.set("next", `${pathname}${search}`);
      return redirectTo(url);
    }
    return response;
  }

  if (pathname.startsWith("/api/") && isProtected && !(await takeRateLimit("api", user.id, 60, 60))) {
    return NextResponse.json({ error: "Too many requests. Try again in a minute." }, { status: 429, headers: { "Retry-After": "60" } });
  }

  if (matches(pathname, guestOnlyRoutes)) {
    return redirectTo(new URL(routes.dashboard, request.url));
  }

  if (isProtected && !matches(pathname, [routes.onboarding])) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("onboarding_completed, role, is_blocked")
      .eq("id", user.id)
      .maybeSingle();

    if (profile?.is_blocked && !matches(pathname, [routes.settings, "/api/account/export"])) {
      if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Account restricted." }, { status: 403 });
      return redirectTo(new URL(routes.settings, request.url));
    }
    if (!profile?.onboarding_completed) {
      return redirectTo(new URL(routes.onboarding, request.url));
    }

    // Admin pages: a real 404 for everyone except platform admins (checked before streaming
    // starts, so the status code is 404, not a streamed "soft 404"). The admin layout checks again.
    const roleRoute = roleRoutes.find((r) => matches(pathname, [r.prefix]));
    const notFound = () => {
      const rewrite = NextResponse.rewrite(new URL(NOT_FOUND_PATH, request.url), { status: 404 });
      response.cookies.getAll().forEach((cookie) => rewrite.cookies.set(cookie));
      return rewrite;
    };
    if (
      (matches(pathname, adminRoutes) && profile.role !== "platform_admin") ||
      (roleRoute && !roleRoute.roles.includes(profile.role))
    ) {
      return notFound();
    }
    // Public lawyer profiles: unknown or unverified ids get a real 404 (the page checks again).
    const lawyerId = pathname.match(/^\/lawyers\/([^/]+)\/?$/)?.[1];
    if (lawyerId && !(await isPublicLawyer(supabase, lawyerId))) {
      return notFound();
    }
    if (pathname === "/admin" || pathname === "/admin/") {
      return redirectTo(new URL(routes.adminLibrary, request.url));
    }
  }

  return response;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function isPublicLawyer(supabase: SupabaseClient<Database>, id: string): Promise<boolean> {
  if (!UUID.test(id)) return false;
  const { data } = await supabase.rpc("public_lawyer_profile", { p_id: id });
  return Boolean(data?.length);
}

/** A path with no route: rewriting to it renders the app's not-found page. */
const NOT_FOUND_PATH = "/__not-found";
