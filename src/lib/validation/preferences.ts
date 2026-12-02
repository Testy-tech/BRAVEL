import { z } from "zod";

export const emailPreferenceKeys = ["email_requests", "email_connections", "email_verification", "email_messages"] as const;
export type EmailPreferenceKey = (typeof emailPreferenceKeys)[number];
export type EmailPreferences = Record<EmailPreferenceKey, boolean>;

export const emailPreferenceDefaults: EmailPreferences = {
  email_requests: true,
  email_connections: true,
  email_verification: true,
  email_messages: false,
};

export const updatePreferenceSchema = z.object({ key: z.enum(emailPreferenceKeys), value: z.boolean() });
