import { cn } from "@/lib/utils";

type OfinMarkProps = { className?: string };

/**
 * Brand mark: an "O" holding a balance beam. Two pans, two sides (client and lawyer),
 * level with each other.
 */
export function OfinMark({ className }: OfinMarkProps) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={cn("size-7", className)}>
      <circle cx="16" cy="16" r="13.25" stroke="currentColor" strokeWidth="3.5" />
      <path d="M8.5 13.5h15" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M16 9.5v13" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M8.5 13.5 6.75 18.5h3.5L8.5 13.5ZM23.5 13.5l-1.75 5h3.5l-1.75-5Z" fill="currentColor" />
    </svg>
  );
}
