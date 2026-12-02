import "server-only";

import type { ShellSummary } from "@/components/app/shell/shell-types";
import { features } from "@/config/nav";
import { routes } from "@/config/site";
import type { CurrentProfile } from "@/server/queries/profile";

/**
 * The sidebar's status card for each role. Later phases add live data here
 * (verification status, AI usage, pending reviews).
 */
export async function getShellSummary(profile: CurrentProfile): Promise<ShellSummary> {
  if (profile.role === "platform_admin") {
    return {
      title: "Administration",
      text: "Review lawyers, manage the legal library and handle reports.",
      cta: { href: routes.adminLawyers, label: "Review lawyers", soon: !features.lawyerProfiles },
    };
  }
  if (profile.role === "client") {
    return {
      title: "Need a person?",
      text: "Verified lawyers in your area. Nothing is shared without your consent.",
      cta: { href: routes.lawyers, label: "Find a lawyer", soon: !features.directory },
    };
  }
  return {
    title: "Verification",
    tag: { label: "Not started", tone: "paper" },
    text: "Verified lawyers appear to clients looking for help in their area.",
    cta: { href: routes.profile, label: "Get verified", soon: !features.lawyerProfiles },
  };
}
