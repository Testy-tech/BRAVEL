import { Skeleton } from "@/components/ui/skeleton";

export default function AppLoading() {
  return (
    <div className="flex flex-col gap-8" aria-busy="true" aria-label="Loading">
      <div className="flex flex-col gap-4 border-b border-ink/10 pb-8">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-12 w-2/3 max-w-lg" />
      </div>
      <div className="grid gap-px bg-ink/10 sm:grid-cols-3">
        <Skeleton className="h-40" />
        <Skeleton className="h-40" />
        <Skeleton className="h-40" />
      </div>
    </div>
  );
}
