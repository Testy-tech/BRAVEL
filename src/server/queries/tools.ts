import "server-only";
import { notFound } from "next/navigation";
import { requireProfile } from "@/server/queries/profile";
export async function requireToolsUser() {
  const profile = await requireProfile();
  if (profile.isBlocked) notFound();
  if (!["lawyer", "firm_admin", "platform_admin"].includes(profile.role)) notFound();
  return profile;
}
