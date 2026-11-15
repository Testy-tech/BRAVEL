import { Badge } from "@/components/ui/badge";
import { coverageLabels, type CoverageLevel } from "@/lib/jurisdictions";
import { cn } from "@/lib/utils";

const coverageStyles: Record<CoverageLevel, string> = {
  full: "bg-emerald-100 text-emerald-900",
  partial: "bg-amber-100 text-amber-900",
  coming_soon: "bg-muted text-muted-foreground",
};

type CoverageBadgeProps = {
  coverage: CoverageLevel;
  className?: string;
};

export function CoverageBadge({ coverage, className }: CoverageBadgeProps) {
  return (
    <Badge variant="secondary" className={cn(coverageStyles[coverage], className)}>
      {coverageLabels[coverage]}
    </Badge>
  );
}
