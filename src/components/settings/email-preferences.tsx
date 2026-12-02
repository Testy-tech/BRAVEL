"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import type { EmailPreferenceKey, EmailPreferences } from "@/lib/validation/preferences";
import { updateEmailPreference } from "@/server/actions/preferences";

export type PreferenceRow = { key: EmailPreferenceKey; label: string; hint: string };

/** One square toggle per email type. Each change saves straight away. */
export function EmailPreferencesForm({ rows, initial }: { rows: PreferenceRow[]; initial: EmailPreferences }) {
  const [values, setValues] = useState(initial);
  const [pending, startTransition] = useTransition();

  function toggle(key: EmailPreferenceKey) {
    const value = !values[key];
    setValues((v) => ({ ...v, [key]: value }));
    startTransition(async () => {
      const res = await updateEmailPreference({ key, value });
      if (res.status === "error") {
        setValues((v) => ({ ...v, [key]: !value }));
        toast.error(res.message);
      }
    });
  }

  return (
    <ul className="divide-y divide-ink/10 border-y border-ink/10" aria-busy={pending}>
      {rows.map((row) => {
        const on = values[row.key];
        const id = `pref-${row.key}`;
        return (
          <li key={row.key} className="flex items-center justify-between gap-6 py-4">
            <span className="flex flex-col gap-1">
              <span id={id} className="text-[0.9375rem] text-ink">
                {row.label}
              </span>
              <span className="text-sm text-ink/60">{row.hint}</span>
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={on}
              aria-labelledby={id}
              onClick={() => toggle(row.key)}
              className={cn(
                "relative flex h-7 w-12 shrink-0 items-center border p-0.5 outline-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt",
                on ? "border-ink bg-ink" : "border-ink/25 bg-paper-deep",
              )}
            >
              <span aria-hidden="true" className={cn("block size-5 transition-transform duration-300", on ? "translate-x-5 bg-lime" : "translate-x-0 bg-white")} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
