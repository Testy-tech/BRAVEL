import type { Metadata } from "next";

import { AuthStage } from "@/components/auth/auth-stage";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Setup screens (onboarding) share the full-screen stage of the auth pages. */
export default function SetupLayout({ children }: { children: React.ReactNode }) {
  return <AuthStage>{children}</AuthStage>;
}
