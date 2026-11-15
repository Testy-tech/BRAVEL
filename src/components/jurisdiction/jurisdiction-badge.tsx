import Link from "next/link";
import { ScaleIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { routes } from "@/config/site";
import { cn } from "@/lib/utils";

type JurisdictionBadgeProps = {
  label: string | null;
  className?: string;
};

/** Shows the active jurisdiction; clicking it opens Settings to change it. */
export function JurisdictionBadge({ label, className }: JurisdictionBadgeProps) {
  const text = label ?? "Choose jurisdiction";

  return (
    <Badge variant="outline" asChild className={cn("h-7 max-w-full gap-1.5 px-2.5", className)}>
      <Link
        href={routes.settings}
        aria-label={label ? `Jurisdiction: ${label}. Change in Settings` : "Choose a jurisdiction in Settings"}
        title="Change jurisdiction in Settings"
      >
        <ScaleIcon aria-hidden="true" />
        <span className="truncate">{text}</span>
      </Link>
    </Badge>
  );
}
