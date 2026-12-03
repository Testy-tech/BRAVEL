"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

type Option = { value: string; label: string };
type Props = {
  jurisdictionGroups: { label: string; options: Option[] }[];
  practiceAreas: Option[];
  languages: readonly string[];
  value: { jurisdiction: string; area: string; language: string };
};

const ANY = "any";

/**
 * Filters for the lawyer directory. They live in the URL (shareable, back button works);
 * every change replaces the search params and the server re-renders the results.
 */
export function DirectoryFilters({ jurisdictionGroups, practiceAreas, languages, value }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [isPending, startTransition] = useTransition();

  function set(key: "jurisdiction" | "area" | "language", next: string) {
    const search = new URLSearchParams(params.toString());
    if (next === ANY) search.delete(key);
    else search.set(key, next);
    startTransition(() => router.replace(`${pathname}?${search.toString()}`, { scroll: false }));
  }

  return (
    <div
      role="search"
      aria-label="Filter lawyers"
      aria-busy={isPending}
      className={cn("grid gap-px border border-ink/10 bg-ink/10 sm:grid-cols-3", isPending && "[&>div]:opacity-70")}
    >
      <Filter id="filter-jurisdiction" label="Where">
        <Select value={value.jurisdiction} onValueChange={(v) => set("jurisdiction", v)}>
          <SelectTrigger id="filter-jurisdiction" className="w-full border-0 bg-transparent px-0 shadow-none">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {jurisdictionGroups.map((group) => (
              <SelectGroup key={group.label}>
                <SelectLabel>{group.label}</SelectLabel>
                {group.options.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            ))}
          </SelectContent>
        </Select>
      </Filter>
      <Filter id="filter-area" label="Practice area">
        <Select value={value.area || ANY} onValueChange={(v) => set("area", v)}>
          <SelectTrigger id="filter-area" className="w-full border-0 bg-transparent px-0 shadow-none">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY}>Any practice area</SelectItem>
            {practiceAreas.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Filter>
      <Filter id="filter-language" label="Speaks">
        <Select value={value.language || ANY} onValueChange={(v) => set("language", v)}>
          <SelectTrigger id="filter-language" className="w-full border-0 bg-transparent px-0 shadow-none">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY}>Any language</SelectItem>
            {languages.map((l) => (
              <SelectItem key={l} value={l}>
                {l}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Filter>
    </div>
  );
}

function Filter({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 bg-white px-4 pt-3 pb-1 transition-opacity focus-within:bg-paper">
      <label htmlFor={id} className="font-mono text-[0.625rem] tracking-[0.1em] text-ink/65 uppercase">
        {label}
      </label>
      {children}
    </div>
  );
}
