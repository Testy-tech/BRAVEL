import "server-only";

import { cache } from "react";

import type { VerificationDocKind } from "@/lib/validation/lawyer";
import type { VerificationStatus } from "@/lib/lawyer";
import { createClient } from "@/lib/supabase/server";

export type PracticeArea = { id: string; slug: string; name: string };

export const getPracticeAreas = cache(async (): Promise<PracticeArea[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase.from("practice_areas").select("id, slug, name").order("sort_order");
  if (error) throw new Error(`Could not load practice areas: ${error.message}`);
  return data;
});

export type MyLawyerProfile = {
  exists: boolean;
  headline: string | null;
  bio: string | null;
  photoPath: string | null;
  yearOfCall: number | null;
  languages: string[];
  firmName: string | null;
  officeCity: string | null;
  consultationNote: string | null;
  acceptingClients: boolean;
  phone: string | null;
  contactEmail: string | null;
  enrolmentNumber: string | null;
  nbaBranch: string | null;
  status: VerificationStatus;
  submittedAt: string | null;
  verifiedAt: string | null;
  expiresAt: string | null;
  rejectionReason: string | null;
  jurisdictionIds: string[];
  practiceAreaIds: string[];
  documents: { kind: VerificationDocKind; fileName: string; uploadedAt: string }[];
  gaps: string[];
};

/** The signed-in lawyer's own profile (RLS: owner only). Empty defaults when not created yet. */
export const getMyLawyerProfile = cache(async (userId: string): Promise<MyLawyerProfile> => {
  const supabase = await createClient();
  const [{ data: lp, error }, { data: js }, { data: pas }, { data: docs }] = await Promise.all([
    supabase.from("lawyer_profiles").select("*").eq("id", userId).maybeSingle(),
    supabase.from("lawyer_jurisdictions").select("jurisdiction_id").eq("lawyer_id", userId),
    supabase.from("lawyer_practice_areas").select("practice_area_id").eq("lawyer_id", userId),
    supabase.from("verification_documents").select("kind, file_name, uploaded_at").eq("lawyer_id", userId),
  ]);
  if (error) throw new Error(`Could not load your lawyer profile: ${error.message}`);

  let gaps: string[] = [];
  if (lp) {
    const { data } = await supabase.rpc("lawyer_submission_gaps", { p_lawyer_id: userId });
    gaps = data ?? [];
  }

  return {
    exists: Boolean(lp),
    headline: lp?.headline ?? null,
    bio: lp?.bio ?? null,
    photoPath: lp?.photo_path ?? null,
    yearOfCall: lp?.year_of_call ?? null,
    languages: lp?.languages ?? ["English"],
    firmName: lp?.firm_name ?? null,
    officeCity: lp?.office_city ?? null,
    consultationNote: lp?.consultation_note ?? null,
    acceptingClients: lp?.accepting_clients ?? true,
    phone: lp?.phone ?? null,
    contactEmail: lp?.contact_email ?? null,
    enrolmentNumber: lp?.enrolment_number ?? null,
    nbaBranch: lp?.nba_branch ?? null,
    status: lp?.verification_status ?? "draft",
    submittedAt: lp?.submitted_at ?? null,
    verifiedAt: lp?.verified_at ?? null,
    expiresAt: lp?.verification_expires_at ?? null,
    rejectionReason: lp?.rejection_reason ?? null,
    jurisdictionIds: (js ?? []).map((r) => r.jurisdiction_id),
    practiceAreaIds: (pas ?? []).map((r) => r.practice_area_id),
    documents: (docs ?? []).map((d) => ({ kind: d.kind, fileName: d.file_name, uploadedAt: d.uploaded_at })),
    gaps: lp ? gaps : ["headline", "enrolment_number", "year_of_call", "jurisdictions", "practice_areas", "call_certificate", "practising_fee_receipt"],
  };
});
