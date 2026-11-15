"use client";

import { useId, useMemo, useState } from "react";
import { InfoIcon } from "lucide-react";

import { CoverageBadge } from "@/components/jurisdiction/coverage-badge";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getCountries, getRegions, type Jurisdiction } from "@/lib/jurisdictions";

type JurisdictionPickerProps = {
  /** Active jurisdictions (countries and regions), loaded in a Server Component. */
  jurisdictions: Jurisdiction[];
  /** The most specific selected jurisdiction id, or null if nothing valid is selected yet. */
  value: string | null;
  /** Called with the most specific id, or null when a country still needs a region. */
  onChange: (id: string | null) => void;
  /** Country to preselect when `value` is empty (e.g. Nigeria during onboarding). */
  defaultCountryId?: string | null;
  /** Validation error from the parent form. */
  error?: string;
  disabled?: boolean;
};

function getInitialCountryId(
  jurisdictions: Jurisdiction[],
  value: string | null,
  defaultCountryId: string | null | undefined,
): string | null {
  const selected = value ? jurisdictions.find((j) => j.id === value) : undefined;
  if (selected) return selected.parent_id ?? selected.id;
  return defaultCountryId ?? null;
}

export function JurisdictionPicker({
  jurisdictions,
  value,
  onChange,
  defaultCountryId,
  error,
  disabled,
}: JurisdictionPickerProps) {
  const id = useId();
  const countryFieldId = `${id}-country`;
  const regionFieldId = `${id}-region`;
  const noteId = `${id}-note`;

  const [countryId, setCountryId] = useState<string | null>(() =>
    getInitialCountryId(jurisdictions, value, defaultCountryId),
  );

  const countries = useMemo(() => getCountries(jurisdictions), [jurisdictions]);
  const country = countries.find((c) => c.id === countryId) ?? null;
  const regions = useMemo(
    () => (country?.has_regions ? getRegions(jurisdictions, country.id) : []),
    [jurisdictions, country],
  );
  const regionId = regions.some((r) => r.id === value) ? value : null;
  const effective = jurisdictions.find((j) => j.id === (regionId ?? (country?.has_regions ? null : country?.id)));
  const needsRegion = Boolean(country?.has_regions && !regionId);

  function handleCountryChange(nextCountryId: string) {
    setCountryId(nextCountryId);
    const next = countries.find((c) => c.id === nextCountryId);
    onChange(next && !next.has_regions ? next.id : null);
  }

  const countryError = !country ? error : undefined;
  const regionError = country && needsRegion && error ? "Choose a state or region." : undefined;

  return (
    <FieldGroup className="gap-4">
      <Field data-invalid={Boolean(countryError) || undefined}>
        <FieldLabel htmlFor={countryFieldId}>Country</FieldLabel>
        <Select value={countryId ?? ""} onValueChange={handleCountryChange} disabled={disabled}>
          <SelectTrigger
            id={countryFieldId}
            className="w-full"
            aria-invalid={Boolean(countryError) || undefined}
          >
            <SelectValue placeholder="Select a country" />
          </SelectTrigger>
          <SelectContent>
            {countries.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                <span>{c.name}</span>
                <CoverageBadge coverage={c.coverage} />
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {countryError ? <FieldError>{countryError}</FieldError> : null}
      </Field>

      {country?.has_regions ? (
        <Field data-invalid={Boolean(regionError) || undefined}>
          <FieldLabel htmlFor={regionFieldId}>State / Region</FieldLabel>
          <Select
            value={regionId ?? ""}
            onValueChange={(nextRegionId) => onChange(nextRegionId)}
            disabled={disabled}
          >
            <SelectTrigger
              id={regionFieldId}
              className="w-full"
              aria-invalid={Boolean(regionError) || undefined}
            >
              <SelectValue placeholder="Select a state or region" />
            </SelectTrigger>
            <SelectContent>
              {regions.map((r) => (
                <SelectItem key={r.id} value={r.id}>
                  <span>{r.name}</span>
                  <CoverageBadge coverage={r.coverage} />
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {regionError ? <FieldError>{regionError}</FieldError> : null}
        </Field>
      ) : null}

      {effective?.coverage === "coming_soon" ? (
        <p
          id={noteId}
          role="status"
          className="flex items-start gap-2 rounded-lg border bg-muted/50 p-3 text-sm text-muted-foreground"
        >
          <InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          Coverage for this jurisdiction is coming soon. You can still explore the app.
        </p>
      ) : null}
    </FieldGroup>
  );
}
