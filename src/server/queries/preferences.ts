import "server-only";

import { createClient } from "@/lib/supabase/server";
import { emailPreferenceDefaults, type EmailPreferences } from "@/lib/validation/preferences";

/** The user's email toggles, or the defaults when they have never changed them. */
export async function getEmailPreferences(): Promise<EmailPreferences> {
  const supabase = await createClient();
  const { data } = await supabase.from("notification_preferences").select("email_requests, email_connections, email_verification, email_messages").maybeSingle();
  return data ?? emailPreferenceDefaults;
}
