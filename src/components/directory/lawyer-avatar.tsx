import { getInitials } from "@/lib/initials";
import { lawyerPhotoUrl } from "@/lib/lawyer";
import { cn } from "@/lib/utils";

/** Square photo, or initials on ink when there is none. */
export function LawyerAvatar({ name, photoPath, className }: { name: string; photoPath: string | null; className?: string }) {
  const src = lawyerPhotoUrl(photoPath);
  return (
    <div className={cn("flex shrink-0 items-center justify-center overflow-hidden bg-ink font-mono text-paper", className)}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- public Supabase Storage object
        <img src={src} alt="" className="size-full object-cover" loading="lazy" />
      ) : (
        <span aria-hidden="true">{getInitials(name)}</span>
      )}
    </div>
  );
}
