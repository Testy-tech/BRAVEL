import { SiteLogo } from "@/components/layout/site-logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col items-center bg-muted/40 px-4 py-10">
      <SiteLogo className="mb-8" />
      <main className="w-full max-w-md">{children}</main>
    </div>
  );
}
