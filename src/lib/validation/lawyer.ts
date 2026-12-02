import { z } from "zod";

const optionalText = (max: number, message?: string) =>
  z
    .string()
    .trim()
    .max(max, message ?? `Use ${max} characters or fewer.`)
    .transform((v) => (v === "" ? null : v))
    .nullable();

const currentYear = new Date().getUTCFullYear();

export const lawyerProfileSchema = z.object({
  headline: optionalText(140),
  bio: optionalText(2000),
  yearOfCall: z
    .union([z.literal(""), z.coerce.number().int().min(1950, "Enter a year from 1950.").max(currentYear, "That year is in the future.")])
    .transform((v) => (v === "" ? null : v))
    .nullable(),
  languages: z.array(z.string().trim().min(2).max(40)).max(10, "Choose up to 10 languages."),
  firmName: optionalText(200),
  officeCity: optionalText(120),
  consultationNote: optionalText(300),
  acceptingClients: z.boolean(),
  phone: z
    .string()
    .trim()
    .max(40)
    .refine((v) => v === "" || /^\+?[0-9 ()-]{7,20}$/.test(v), "Enter a valid phone number.")
    .transform((v) => (v === "" ? null : v))
    .nullable(),
  contactEmail: z
    .union([z.literal(""), z.email("Enter a valid email address.").max(254)])
    .transform((v) => (v === "" ? null : v))
    .nullable(),
  enrolmentNumber: z
    .string()
    .trim()
    .max(40)
    .refine((v) => v === "" || /^[A-Za-z0-9/ .-]{3,40}$/.test(v), "Use letters, numbers, slashes or dashes.")
    .transform((v) => (v === "" ? null : v.toUpperCase()))
    .nullable(),
  nbaBranch: optionalText(120),
  jurisdictionIds: z.array(z.uuid()).max(20),
  practiceAreaIds: z.array(z.uuid()).max(10, "Choose up to 10 practice areas."),
});

export type LawyerProfileInput = z.input<typeof lawyerProfileSchema>;
export type LawyerProfileValues = z.output<typeof lawyerProfileSchema>;

export const verificationDocKinds = ["call_certificate", "practising_fee_receipt", "id_document"] as const;
export type VerificationDocKind = (typeof verificationDocKinds)[number];

export const verificationDocLabels: Record<VerificationDocKind, { label: string; hint: string; required: boolean }> = {
  call_certificate: { label: "Call to Bar certificate", hint: "Your certificate of call to the Nigerian Bar.", required: true },
  practising_fee_receipt: { label: "Practising fee receipt", hint: "Receipt for this year's bar practising fee.", required: true },
  id_document: { label: "Photo ID (optional)", hint: "Passport, driver's licence or NIN slip.", required: false },
};

export const recordDocumentSchema = z.object({
  kind: z.enum(verificationDocKinds),
  path: z.string().min(10).max(400),
  fileName: z.string().trim().min(1).max(200),
});

export const recordPhotoSchema = z.object({ path: z.string().min(10).max(300) });

export const adminVerificationSchema = z
  .object({
    lawyerId: z.uuid(),
    status: z.enum(["verified", "rejected", "suspended"]),
    reason: z.string().trim().max(1000).optional(),
  })
  .refine((v) => v.status === "verified" || (v.reason && v.reason.length >= 5), {
    message: "Give a reason the lawyer will see (at least 5 characters).",
    path: ["reason"],
  });

export const uploadLimits = {
  document: { maxBytes: 10 * 1024 * 1024, types: ["application/pdf", "image/jpeg", "image/png"] },
  photo: { maxBytes: 5 * 1024 * 1024, types: ["image/jpeg", "image/png", "image/webp"] },
} as const;

export const submissionGapLabels: Record<string, string> = {
  headline: "a headline",
  enrolment_number: "your enrolment number",
  year_of_call: "your year of call",
  full_name: "your full name (in Settings)",
  jurisdictions: "where you practise",
  practice_areas: "at least one practice area",
  call_certificate: "your Call to Bar certificate",
  practising_fee_receipt: "your practising fee receipt",
};
