import { ExternalLinkIcon } from "lucide-react";

import { cn } from "@/lib/utils";

type SourceCreditProps = {
  sourceName: string;
  licence: string;
  sourceUrl?: string | null;
  className?: string;
};

/**
 * "Source: <source_name> · <licence>", linking to the source when known.
 * Every displayed legal passage must show this (see CLAUDE.md guardrails).
 */
export function SourceCredit({ sourceName, licence, sourceUrl, className }: SourceCreditProps) {
  return (
    <p className={cn("text-xs text-muted-foreground", className)}>
      Source:{" "}
      {sourceUrl ? (
        <a
          href={sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-0.5 font-medium text-foreground underline underline-offset-2 hover:no-underline"
        >
          {sourceName}
          <ExternalLinkIcon className="size-3" aria-hidden="true" />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      ) : (
        <span className="font-medium text-foreground">{sourceName}</span>
      )}{" "}
      · {licence}
    </p>
  );
}
