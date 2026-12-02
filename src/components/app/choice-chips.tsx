"use client";

import { CheckIcon } from "lucide-react";

import { cn } from "@/lib/utils";

type Option = { value: string; label: string; hint?: string };

type ChoiceChipsProps = {
  legend: string;
  options: Option[];
  value: string[];
  onChange: (next: string[]) => void;
  max?: number;
  size?: "sm" | "md";
  invalid?: boolean;
  describedBy?: string;
};

/** Multi-select as square chips; selected chips turn lime. Native checkboxes, so it works with the keyboard. */
export function ChoiceChips({ legend, options, value, onChange, max, size = "md", invalid, describedBy }: ChoiceChipsProps) {
  const atMax = max !== undefined && value.length >= max;
  return (
    <fieldset aria-invalid={invalid || undefined} aria-describedby={describedBy}>
      <legend className="sr-only">{legend}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => {
          const checked = value.includes(o.value);
          const disabled = !checked && atMax;
          return (
            <label
              key={o.value}
              className={cn(
                "group relative inline-flex cursor-pointer items-center gap-2 border transition-colors duration-300 select-none has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-cobalt",
                size === "sm" ? "h-8 px-2.5 text-[0.8125rem]" : "h-10 px-3.5 text-sm",
                checked ? "border-ink bg-lime text-ink" : "border-ink/15 bg-white text-ink/80 hover:border-ink/40",
                disabled && "cursor-not-allowed opacity-40",
              )}
              title={o.hint}
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={checked}
                disabled={disabled}
                onChange={(e) => onChange(e.target.checked ? [...value, o.value] : value.filter((v) => v !== o.value))}
              />
              <span className={cn("flex size-3.5 items-center justify-center border", checked ? "border-ink bg-ink text-lime" : "border-ink/30")}>
                {checked ? <CheckIcon className="size-3" strokeWidth={3} /> : null}
              </span>
              {o.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
