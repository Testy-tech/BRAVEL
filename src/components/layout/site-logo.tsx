import Link from "next/link";

import { OfinMark } from "@/components/brand/ofin-mark";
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
        "inline-flex items-center gap-2 rounded-md text-lg font-medium tracking-[-0.03em] outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        className,
      )}
    >
      <OfinMark className="size-6" />
      <span className="truncate">{siteConfig.name}</span>
    </Link>
  );
}
