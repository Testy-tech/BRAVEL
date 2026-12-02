import "server-only";

import { createClient } from "@/lib/supabase/server";

export type DirectoryLawyer = {
  id: string;
  name: string;
  headline: string | null;
  photoPath: string | null;
  yearOfCall: number | null;
  languages: string[];
  firmName: string | null;
  officeCity: string | null;
  practiceAreas: string[];
  speaksLanguage: boolean;
  /** 0 = practises in the exact jurisdiction, 1 = country-wide, 2 = another region of the country. */
  scopeRank: number;
  matchJurisdictionId: string | null;
};

export type DirectoryFilters = {
  jurisdictionId: string;
  practiceAreaId?: string | null;
  language?: string | null;
  limit?: number;
};

/**
 * Verified lawyers for the filters, ranked by match_lawyers(). The directory treats a language
 * as a filter; the request shortlist (Phase D) uses it only for ranking.
 */
export async function findLawyers({ jurisdictionId, practiceAreaId, language, limit = 48 }: DirectoryFilters): Promise<DirectoryLawyer[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("match_lawyers", {
    p_jurisdiction_id: jurisdictionId,
    p_practice_area_id: practiceAreaId ?? undefined,
    p_language: language ?? undefined,
    p_limit: limit,
  });
  if (error) throw new Error(`Could not load lawyers: ${error.message}`);

  return data
    .filter((row) => !language || row.speaks_language)
    .map((row) => ({
      id: row.id,
      name: row.full_name ?? "Lawyer",
      headline: row.headline,
      photoPath: row.photo_path,
      yearOfCall: row.year_of_call,
      languages: row.languages ?? [],
      firmName: row.firm_name,
      officeCity: row.office_city,
      practiceAreas: row.practice_areas ?? [],
      speaksLanguage: row.speaks_language,
      scopeRank: row.scope_rank,
      matchJurisdictionId: row.match_jurisdiction_id,
    }));
}

export type PublicLawyerProfile = {
  id: string;
  name: string;
  headline: string | null;
  bio: string | null;
  photoPath: string | null;
  yearOfCall: number | null;
  languages: string[];
  firmName: string | null;
  officeCity: string | null;
  consultationNote: string | null;
  acceptingClients: boolean;
  verifiedAt: string | null;
  jurisdictionIds: string[];
  practiceAreaIds: string[];
};

/** A verified lawyer's public profile, or null. Never includes contact details. */
export async function getPublicLawyer(id: string): Promise<PublicLawyerProfile | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("public_lawyer_profile", { p_id: id });
  if (error) throw new Error(`Could not load the profile: ${error.message}`);
  const row = data[0];
  if (!row) return null;
  return {
    id: row.id,
    name: row.full_name ?? "Lawyer",
    headline: row.headline,
    bio: row.bio,
    photoPath: row.photo_path,
    yearOfCall: row.year_of_call,
    languages: row.languages ?? [],
    firmName: row.firm_name,
    officeCity: row.office_city,
    consultationNote: row.consultation_note,
    acceptingClients: row.accepting_clients,
    verifiedAt: row.verified_at,
    jurisdictionIds: row.jurisdiction_ids ?? [],
    practiceAreaIds: row.practice_area_ids ?? [],
  };
}
