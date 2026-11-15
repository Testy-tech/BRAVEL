import { z } from "zod";

export const jurisdictionIdSchema = z.uuid("Choose a jurisdiction.");

export const jurisdictionFormSchema = z.object({
  jurisdictionId: jurisdictionIdSchema,
});
export type JurisdictionFormInput = z.infer<typeof jurisdictionFormSchema>;

export const profileFormSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Enter your full name.")
    .max(200, "Use 200 characters or fewer."),
});
export type ProfileFormInput = z.infer<typeof profileFormSchema>;
