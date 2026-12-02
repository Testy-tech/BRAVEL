"use server";

import { actionError, actionSuccess, type ActionResult } from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";
import { updatePreferenceSchema } from "@/lib/validation/preferences";
import { requireProfile } from "@/server/queries/profile";
import { getEmailPreferences } from "@/server/queries/preferences";

export async function updateEmailPreference(input: unknown): Promise<ActionResult> {
  const profile = await requireProfile();
  const parsed = updatePreferenceSchema.safeParse(input);
  if (!parsed.success) return actionError("That setting couldn't be saved.");
  const current = await getEmailPreferences();
  const supabase = await createClient();
  const { error } = await supabase
    .from("notification_preferences")
    .upsert({ ...current, user_id: profile.id, [parsed.data.key]: parsed.data.value }, { onConflict: "user_id" });
  if (error) return actionError("That setting couldn't be saved. Please try again.");
  return actionSuccess("Saved.");
}
