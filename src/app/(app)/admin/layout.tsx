import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { requirePlatformAdmin } from "@/server/queries/profile";

/**
 * Admin area: platform admins only. The proxy already returns a 404 to everyone else before
 * streaming starts; this server-side guard is the second check. Navigation lives in the sidebar.
 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <AdminGuard>{children}</AdminGuard>
    </Suspense>
  );
}

async function AdminGuard({ children }: { children: React.ReactNode }) {
  await requirePlatformAdmin();
  return <>{children}</>;
}

function AdminSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}
