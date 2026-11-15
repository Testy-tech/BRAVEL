"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";

import { routes } from "@/config/site";
import { actionError, actionSuccess, type ActionResult } from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";
import {
  jurisdictionFormSchema,
  profileFormSchema,
  type JurisdictionFormInput,
  type ProfileFormInput,
} from "@/lib/validation/profile";
import { validateSelectableJurisdiction } from "@/server/queries/jurisdictions";

async function getAuthedClient() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(routes.signIn);
  return { supabase, user };
}

export async function updateProfile(input: ProfileFormInput): Promise<ActionResult> {
  const parsed = profileFormSchema.safeParse(input);
  if (!parsed.success) return actionError("Please enter your full name.");

  const { supabase, user } = await getAuthedClient();
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: parsed.data.fullName })
    .eq("id", user.id);

  if (error) return actionError("We could not save your profile. Please try again.");
  refresh();
  return actionSuccess("Profile saved.");
}

export async function updateDefaultJurisdiction(
  input: JurisdictionFormInput,
): Promise<ActionResult> {
  const parsed = jurisdictionFormSchema.safeParse(input);
  if (!parsed.success) return actionError("Please choose a jurisdiction.");

  const { supabase, user } = await getAuthedClient();
  const invalid = await validateSelectableJurisdiction(parsed.data.jurisdictionId);
  if (invalid) return actionError(invalid);

  const { error } = await supabase
    .from("profiles")
    .update({ default_jurisdiction_id: parsed.data.jurisdictionId })
    .eq("id", user.id);

  if (error) return actionError("We could not save your jurisdiction. Please try again.");
  refresh();
  return actionSuccess("Jurisdiction updated.");
}
