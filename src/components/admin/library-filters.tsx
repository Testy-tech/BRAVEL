"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { Field, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { docTypeLabels, legalDocTypes } from "@/lib/legal";

const ALL = "all";

type LibraryFiltersProps = {
  jurisdictions: { code: string; label: string }[];
};

export function LibraryFilters({ jurisdictions }: LibraryFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function update(name: "jurisdiction" | "type", value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value === ALL) params.delete(name);
    else params.set(name, value);
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:max-w-xl">
      <Field>
        <FieldLabel htmlFor="filter-jurisdiction">Jurisdiction</FieldLabel>
        <Select value={searchParams.get("jurisdiction") ?? ALL} onValueChange={(v) => update("jurisdiction", v)}>
          <SelectTrigger id="filter-jurisdiction" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All jurisdictions</SelectItem>
            {jurisdictions.map((j) => (
              <SelectItem key={j.code} value={j.code}>
                {j.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field>
        <FieldLabel htmlFor="filter-type">Type</FieldLabel>
        <Select value={searchParams.get("type") ?? ALL} onValueChange={(v) => update("type", v)}>
          <SelectTrigger id="filter-type" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All types</SelectItem>
            {legalDocTypes.map((type) => (
              <SelectItem key={type} value={type}>
                {docTypeLabels[type]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
    </div>
  );
}
