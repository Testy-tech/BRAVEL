import { cn } from "@/lib/utils";

const cols = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-2 lg:grid-cols-3",
  4: "sm:grid-cols-2 xl:grid-cols-4",
} as const;

/** The 1px-gap grid used across the brand: hairlines come from the gap, tiles sit on paper. */
export function TileGrid({ children, columns = 3, className, as: Tag = "div" }: { children: React.ReactNode; columns?: keyof typeof cols; className?: string; as?: "div" | "ul" }) {
  return <Tag className={cn("grid gap-px border border-ink/10 bg-ink/10", cols[columns], className)}>{children}</Tag>;
}

/** Base tile styles: paper, white on hover, lime when featured. */
export function tileClass(opts: { featured?: boolean; interactive?: boolean } = {}) {
  return cn(
    "relative flex flex-col bg-paper p-5 transition-colors duration-500 lg:p-6",
    opts.featured && "bg-lime",
    opts.interactive && !opts.featured && "hover:bg-white focus-within:bg-white",
  );
}
