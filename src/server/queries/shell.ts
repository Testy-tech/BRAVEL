import "server-only";

import type { ShellSummary } from "@/components/app/shell/shell-types";
import { features } from "@/config/nav";
import { routes } from "@/config/site";
import { verificationStatusMeta } from "@/lib/lawyer";
import { createClient } from "@/lib/supabase/server";
import type { CurrentProfile } from "@/server/queries/profile";

/** The sidebar's status card for each role, with live data where it exists. */
export async function getShellSummary(profile: CurrentProfile): Promise<ShellSummary> {
  const supabase = await createClient();

  if (profile.role === "platform_admin") {
    const { count } = await supabase
      .from("lawyer_profiles")
      .select("id", { count: "exact", head: true })
      .eq("verification_status", "pending");
    return {
      title: "Administration",
      tag: count ? { label: `${count} pending`, tone: "sun" } : undefined,
      text: count ? "Lawyers are waiting for verification." : "Nothing waiting for review.",
      cta: { href: routes.adminLawyers, label: "Review lawyers", soon: !features.lawyerProfiles },
    };
  }

  if (profile.role === "client") {
    // Lawyers who accepted an open request and are waiting for the client to confirm.
    const { data: waiting } = await supabase
      .from("request_recipients")
      .select("id, matter_requests!inner(status)")
      .eq("status", "accepted")
      .eq("matter_requests.status", "open");
    const n = waiting?.length ?? 0;
    if (n > 0) {
      return {
        title: "Your requests",
        tag: { label: `${n} to confirm`, tone: "lime" },
        text: n === 1 ? "A lawyer accepted. Confirm to connect." : "Lawyers accepted. Choose who to connect with.",
        cta: { href: routes.requests, label: "Review requests" },
      };
    }
    return {
      title: "Need a person?",
      text: "Verified lawyers in your area. Nothing is shared without your consent.",
      cta: features.requests ? { href: routes.newRequest, label: "Find a lawyer" } : { href: routes.lawyers, label: "Find a lawyer", soon: !features.directory },
    };
  }

  const { data: lp } = await supabase
    .from("lawyer_profiles")
    .select("verification_status")
    .eq("id", profile.id)
    .maybeSingle();
  const status = lp?.verification_status ?? "draft";
  const meta = verificationStatusMeta[status];
  const tone = meta.tone === "lime" || meta.tone === "sun" || meta.tone === "blush" ? meta.tone : "paper";
  const text = {
    draft: "Verified lawyers appear to clients looking for help in their area.",
    pending: "We're checking your documents. Usually one to two working days.",
    verified: "Clients in your area can find you.",
    rejected: "Your submission needs changes. See your profile.",
    suspended: "Your profile is hidden from clients.",
  }[status];
  if (status === "verified" && features.requests) {
    const { data: inbox } = await supabase.rpc("lawyer_request_inbox");
    const fresh = (inbox ?? []).filter((r) => r.status === "sent").length;
    return {
      title: "Inbox",
      tag: fresh ? { label: `${fresh} new`, tone: "lime" } : { label: "Verified", tone: "lime" },
      text: fresh ? "Clients are waiting for an answer." : "Clients in your area can find you.",
      cta: fresh ? { href: routes.inbox, label: "Open inbox" } : { href: routes.profile, label: "View profile" },
    };
  }
  return {
    title: "Verification",
    tag: { label: status === "draft" && !lp ? "Not started" : meta.label, tone },
    text,
    cta: {
      href: routes.profile,
      label: status === "verified" ? "View profile" : status === "pending" ? "View submission" : "Get verified",
    },
  };
}
