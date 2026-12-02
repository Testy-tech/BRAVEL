import type { Enums, Tables } from "@/types/database";

export type Jurisdiction = Pick<
  Tables<"jurisdictions">,
  "id" | "parent_id" | "code" | "name" | "level" | "has_regions" | "coverage" | "sort_order"
>;

export type CoverageLevel = Enums<"coverage_level">;

export const coverageLabels: Record<CoverageLevel, string> = {
  full: "Full",
  partial: "Partial",
  coming_soon: "Coming soon",
};

const bySortOrder = (a: Jurisdiction, b: Jurisdiction) =>
  a.sort_order - b.sort_order || a.name.localeCompare(b.name);

export function getCountries(list: Jurisdiction[]): Jurisdiction[] {
  return list.filter((j) => j.level === "country").sort(bySortOrder);
}

export function getRegions(list: Jurisdiction[], countryId: string): Jurisdiction[] {
  return list.filter((j) => j.parent_id === countryId).sort(bySortOrder);
}

/**
 * A jurisdiction can be saved if it is a region, or a country without regions.
 * A country that has regions needs a region chosen.
 */
export function isSelectableJurisdiction(j: Jurisdiction): boolean {
  return j.level === "region" || !j.has_regions;
}

/** "Nigeria · Lagos State" for a region, "Germany" for a country. */
export function formatJurisdictionLabel(list: Jurisdiction[], id: string | null): string | null {
  if (!id) return null;
  const jurisdiction = list.find((j) => j.id === id);
  if (!jurisdiction) return null;
  if (!jurisdiction.parent_id) return jurisdiction.name;
  const parent = list.find((j) => j.id === jurisdiction.parent_id);
  return parent ? `${parent.name} · ${jurisdiction.name}` : jurisdiction.name;
}

/** Select options grouped by country: "All of Nigeria", then its regions. */
export function jurisdictionSelectGroups(list: Jurisdiction[]): { label: string; options: { value: string; label: string }[] }[] {
  return getCountries(list).map((country) => ({
    label: country.name,
    options: [
      { value: country.id, label: country.has_regions ? `All of ${country.name}` : country.name },
      ...getRegions(list, country.id).map((r) => ({ value: r.id, label: r.name })),
    ],
  }));
}
