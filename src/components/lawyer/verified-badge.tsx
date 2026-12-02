import { CheckIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/** Lime square chip shown on verified lawyer profiles. */
export function VerifiedBadge({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex h-6 items-center gap-1 bg-lime px-1.5 font-mono text-[0.625rem] tracking-[0.1em] text-ink", className)}>
      <CheckIcon className="size-3" strokeWidth={3} aria-hidden="true" />
      VERIFIED
    </span>
  );
}
