import { cn } from "@/lib/utils";

const cols = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-2 lg:grid-cols-3",
  4: "sm:grid-cols-2 xl:grid-cols-4",
} as const;

/** Classes for the tile grid, for when another element (e.g. Reveal) has to be the grid. */
export function tileGridClass(columns: keyof typeof cols = 3, className?: string) {
  return cn("grid gap-px border border-ink/10 bg-ink/10", cols[columns], className);
}

/** The 1px-gap grid used across the brand: hairlines come from the gap, tiles sit on paper. */
export function TileGrid({ children, columns = 3, className, as: Tag = "div" }: { children: React.ReactNode; columns?: keyof typeof cols; className?: string; as?: "div" | "ul" }) {
  return <Tag className={tileGridClass(columns, className)}>{children}</Tag>;
}

/** Base tile styles: paper, white on hover, lime when featured. */
export function tileClass(opts: { featured?: boolean; interactive?: boolean } = {}) {
  return cn(
    "relative flex flex-col bg-paper p-5 transition-colors duration-500 lg:p-6",
    opts.featured && "bg-lime",
    opts.interactive && !opts.featured && "hover:bg-white focus-within:bg-white",
  );
}

const lgSpan = { 1: "lg:col-span-1", 2: "lg:col-span-2" } as const;

/**
 * Fills the empty end of a 3-column tile grid with plain paper, so the gap colour never shows
 * as a grey block. Renders nothing when the rows are already full.
 */
export function TileFiller({ count, as: Tag = "li", children }: { count: number; as?: "li" | "div"; children?: React.ReactNode }) {
  const sm = count % 2;
  const lg = (3 - (count % 3)) % 3;
  if (!sm && !lg) return null;
  return (
    <Tag
      aria-hidden={children ? undefined : true}
      className={cn("hidden bg-paper", sm ? "sm:block" : "sm:hidden", lg ? `lg:block ${lgSpan[lg as 1 | 2]}` : "lg:hidden")}
    >
      {children}
    </Tag>
  );
}
