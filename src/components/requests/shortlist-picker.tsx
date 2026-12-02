"use client";

import { CheckIcon } from "lucide-react";

import { TileFiller } from "@/components/app/tile-grid";
import { LawyerAvatar } from "@/components/directory/lawyer-avatar";
import { VerifiedBadge } from "@/components/lawyer/verified-badge";
import { cn } from "@/lib/utils";
import type { DirectoryLawyer } from "@/server/queries/directory";

type Props = {
  lawyers: DirectoryLawyer[];
  value: string[];
  onChange: (next: string[]) => void;
  max: number;
};

/**
 * Selectable lawyer tiles; selected tiles turn lime. Native checkboxes underneath, so it works
 * with the keyboard and screen readers.
 */
export function ShortlistPicker({ lawyers, value, onChange, max }: Props) {
  const atMax = value.length >= max;
  return (
    <fieldset>
      <legend className="sr-only">Choose up to {max} lawyers</legend>
      <ul className="grid gap-px border border-ink/10 bg-ink/10 sm:grid-cols-2 lg:grid-cols-3">
        {lawyers.map((lawyer) => {
          const checked = value.includes(lawyer.id);
          const disabled = !checked && atMax;
          return (
            <li key={lawyer.id} className="flex">
              <label
                className={cn(
                  "relative flex w-full cursor-pointer flex-col gap-4 p-5 transition-colors duration-300 has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-cobalt",
                  checked ? "bg-lime" : "bg-paper hover:bg-white",
                  disabled && "cursor-not-allowed opacity-50 hover:bg-paper",
                )}
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={checked}
                  disabled={disabled}
                  onChange={() => onChange(checked ? value.filter((v) => v !== lawyer.id) : [...value, lawyer.id])}
                />
                <span
                  aria-hidden="true"
                  className={cn("absolute top-4 right-4 flex size-6 items-center justify-center border", checked ? "border-ink bg-ink text-lime" : "border-ink/25 bg-white")}
                >
                  {checked ? <CheckIcon className="size-4" strokeWidth={3} /> : null}
                </span>
                <span className="flex items-center gap-3 pr-8">
                  <LawyerAvatar name={lawyer.name} photoPath={lawyer.photoPath} className="size-11 text-xs" />
                  <span className="flex min-w-0 flex-col items-start gap-1">
                    <span className="truncate text-[0.9375rem] text-ink">{lawyer.name}</span>
                    <VerifiedBadge className="h-5" />
                  </span>
                </span>
                {lawyer.headline ? <span className="line-clamp-2 text-sm text-ink/70">{lawyer.headline}</span> : null}
                <span className="mt-auto font-mono text-[0.625rem] tracking-[0.08em] text-ink/55 uppercase">
                  {[lawyer.officeCity, lawyer.yearOfCall ? `Called ${lawyer.yearOfCall}` : null, lawyer.scopeRank > 0 ? "Nationwide" : null].filter(Boolean).join(" · ")}
                </span>
              </label>
            </li>
          );
        })}
        <TileFiller count={lawyers.length} />
      </ul>
    </fieldset>
  );
}
