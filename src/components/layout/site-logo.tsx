import Link from "next/link";
import { ScaleIcon } from "lucide-react";

import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

type SiteLogoProps = {
  href?: string;
  className?: string;
};

export function SiteLogo({ href = "/", className }: SiteLogoProps) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2 rounded-md font-semibold tracking-tight outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        className,
      )}
    >
      <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
        <ScaleIcon className="size-4" aria-hidden="true" />
      </span>
      <span className="truncate">{siteConfig.name}</span>
    </Link>
  );
}
