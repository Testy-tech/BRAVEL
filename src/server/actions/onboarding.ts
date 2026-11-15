"use server";

import { redirect } from "next/navigation";

import { routes } from "@/config/site";
import { actionError, type ActionResult } from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";
import { jurisdictionFormSchema, type JurisdictionFormInput } from "@/lib/validation/profile";
import { validateSelectableJurisdiction } from "@/server/queries/jurisdictions";

export async function completeOnboarding(input: JurisdictionFormInput): Promise<ActionResult> {
  const parsed = jurisdictionFormSchema.safeParse(input);
  if (!parsed.success) return actionError("Please choose a jurisdiction.");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(routes.signIn);

  const invalid = await validateSelectableJurisdiction(parsed.data.jurisdictionId);
  if (invalid) return actionError(invalid);

  const { error } = await supabase
    .from("profiles")
    .update({
      default_jurisdiction_id: parsed.data.jurisdictionId,
      onboarding_completed: true,
    })
    .eq("id", user.id);

  if (error) return actionError("We could not save your jurisdiction. Please try again.");
  redirect(routes.dashboard);
}
