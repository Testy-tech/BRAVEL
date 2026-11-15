import "server-only";

import { cache } from "react";

import { createClient } from "@/lib/supabase/server";
import {
  formatJurisdictionLabel,
  isSelectableJurisdiction,
  type Jurisdiction,
} from "@/lib/jurisdictions";

/** All active jurisdictions (countries and regions), ordered for display. Deduplicated per request. */
export const getActiveJurisdictions = cache(async (): Promise<Jurisdiction[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("jurisdictions")
    .select("id, parent_id, code, name, level, has_regions, coverage, sort_order")
    .eq("is_active", true)
    .order("sort_order")
    .order("name");

  if (error) throw new Error(`Could not load jurisdictions: ${error.message}`);
  return data;
});

/** "Nigeria · Lagos State" or "Germany"; null if the id is empty or unknown. */
export async function getJurisdictionLabel(id: string | null): Promise<string | null> {
  if (!id) return null;
  const jurisdictions = await getActiveJurisdictions();
  return formatJurisdictionLabel(jurisdictions, id);
}

/**
 * Server-side check that an id is an active jurisdiction that can be saved
 * (a region, or a country without regions). Returns an error message or null.
 */
export async function validateSelectableJurisdiction(id: string): Promise<string | null> {
  const jurisdictions = await getActiveJurisdictions();
  const jurisdiction = jurisdictions.find((j) => j.id === id);
  if (!jurisdiction) return "That jurisdiction is not available.";
  if (!isSelectableJurisdiction(jurisdiction)) return "Please choose a state or region.";
  return null;
}
