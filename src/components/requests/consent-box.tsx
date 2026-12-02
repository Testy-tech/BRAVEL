"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";

type Props = {
  id: string;
  title: string;
  text: string;
  checkbox: string;
  version: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  className?: string;
};

/** Plain-language consent with an unticked box the person must tick. Shows the wording version. */
export function ConsentBox({ id, title, text, checkbox, version, checked, onCheckedChange, className }: Props) {
  return (
    <div className={cn("flex flex-col gap-4 border border-ink bg-white p-5 sm:p-6", className)}>
      <div className="flex items-start justify-between gap-4">
        <p className="text-lg leading-tight tracking-[-0.02em] text-ink">{title}</p>
        <span className="shrink-0 font-mono text-[0.5625rem] tracking-[0.1em] text-ink/45 uppercase">{version}</span>
      </div>
      <p className="text-sm leading-relaxed text-ink/75">{text}</p>
      <div className="flex items-start gap-3 border-t border-ink/10 pt-4">
        <Checkbox id={id} checked={checked} onCheckedChange={(v) => onCheckedChange(v === true)} className="mt-0.5" />
        <label htmlFor={id} className="text-sm text-ink">
          {checkbox}
        </label>
      </div>
    </div>
  );
}
