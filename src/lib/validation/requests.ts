import { z } from "zod";

import { consentWording } from "@/lib/consent";

const uuid = z.uuid("Something went wrong. Please refresh and try again.");

export const urgencies = ["low", "normal", "urgent"] as const;
export const requestLimits = { summaryMin: 30, summaryMax: 1500, budgetMax: 100, maxLawyers: 3 } as const;

export const requestDetailsSchema = z.object({
  jurisdictionId: uuid,
  practiceAreaId: z.uuid("Choose a practice area."),
  summary: z
    .string()
    .trim()
    .min(requestLimits.summaryMin, `Please describe your matter in at least ${requestLimits.summaryMin} characters.`)
    .max(requestLimits.summaryMax, `Keep it under ${requestLimits.summaryMax} characters.`),
  urgency: z.enum(urgencies),
  budgetRange: z.string().trim().max(requestLimits.budgetMax).optional().default(""),
});
export type RequestDetailsInput = z.input<typeof requestDetailsSchema>;
export type RequestDetails = z.output<typeof requestDetailsSchema>;

const lawyerIds = z.array(uuid).min(1, "Pick at least one lawyer.").max(requestLimits.maxLawyers, `Pick up to ${requestLimits.maxLawyers} lawyers.`);
const summaryConsent = z.literal(true, { message: "Please tick the box to agree before sending." });

export const submitRequestSchema = z.object({
  details: requestDetailsSchema,
  lawyerIds,
  consent: summaryConsent,
  consentVersion: z.literal(consentWording.summary.version),
});

export const sendMoreSchema = z.object({
  requestId: uuid,
  lawyerIds,
  consent: summaryConsent,
  consentVersion: z.literal(consentWording.summary.version),
});

export const confirmConnectionSchema = z.object({
  recipientId: uuid,
  consent: z.literal(true, { message: "Please tick the box to agree before connecting." }),
  consentVersion: z.literal(consentWording.contactDetails.version),
});

export const respondSchema = z.object({
  recipientId: uuid,
  accept: z.boolean(),
  reason: z.string().trim().max(500, "Keep the reason under 500 characters.").optional().default(""),
});

export const idSchema = uuid;
