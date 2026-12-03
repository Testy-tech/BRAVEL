import "server-only";

import { cache } from "react";
import { notFound, redirect } from "next/navigation";

import { routes } from "@/config/site";
import { createClient } from "@/lib/supabase/server";
import type { UserRole } from "@/lib/roles";

export type CurrentProfile = {
  id: string;
  email: string;
  role: UserRole;
  fullName: string | null;
  defaultJurisdictionId: string | null;
  onboardingCompleted: boolean;
  isBlocked: boolean;
};

/** The verified current user (uses getUser(), which checks the token with Supabase Auth). */
export const getCurrentUser = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

/** The signed-in user's profile, or null when signed out. Deduplicated per request. */
export const getCurrentProfile = cache(async (): Promise<CurrentProfile | null> => {
  const user = await getCurrentUser();
  if (!user) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, role, full_name, default_jurisdiction_id, onboarding_completed, is_blocked")
    .eq("id", user.id)
    .maybeSingle();

  if (error) throw new Error(`Could not load your profile: ${error.message}`);
  if (!data) return null;

  return {
    id: data.id,
    email: user.email ?? "",
    role: data.role,
    fullName: data.full_name,
    defaultJurisdictionId: data.default_jurisdiction_id,
    onboardingCompleted: data.onboarding_completed,
    isBlocked: data.is_blocked,
  };
});

/** Like getCurrentProfile, but redirects to sign-in when there is no signed-in user. */
export async function requireProfile(): Promise<CurrentProfile> {
  const profile = await getCurrentProfile();
  if (!profile) redirect(routes.signIn);
  return profile;
}

/** Platform admins only. Everyone else gets a 404, so admin pages are not revealed. */
export async function requirePlatformAdmin(): Promise<CurrentProfile> {
  const profile = await requireProfile();
  if (profile.role !== "platform_admin") notFound();
  return profile;
}
