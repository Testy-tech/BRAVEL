"use client";

import { useTransition } from "react";
import { toast } from "sonner";

import { Notice } from "@/components/app/notice";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import type { VerificationStatus } from "@/lib/lawyer";
import { submissionGapLabels } from "@/lib/validation/lawyer";
import { submitForReview, withdrawSubmission } from "@/server/actions/lawyer-profile";

type Props = {
  status: VerificationStatus;
  gaps: string[];
  submittedAt: string | null;
  expiresAt: string | null;
  rejectionReason: string | null;
};

/** Where the lawyer stands, and the one action that moves them forward. */
export function VerificationPanel({ status, gaps, submittedAt, expiresAt, rejectionReason }: Props) {
  const [isPending, startTransition] = useTransition();
  const run = (fn: typeof submitForReview) =>
    startTransition(async () => {
      const r = await fn();
      if (r.status === "error") toast.error(r.message);
      else toast.success(r.message);
    });

  const ready = gaps.length === 0;
  const missing = gaps.map((g) => submissionGapLabels[g] ?? g);

  if (status === "verified") {
    return (
      <Notice tone="success" eyebrow="Verified" title="Clients in your area can find you.">
        Verification renews on {formatDate(expiresAt)}. We&apos;ll remind you a month before.
      </Notice>
    );
  }
  if (status === "pending") {
    return (
      <Notice
        tone="warning"
        eyebrow="Pending review"
        title="We're checking your documents."
        actions={
          <Button variant="outline" disabled={isPending} onClick={() => run(withdrawSubmission)}>
            Withdraw to edit
          </Button>
        }
      >
        Submitted {formatDate(submittedAt)}. Most reviews take one to two working days.
      </Notice>
    );
  }
  if (status === "suspended") {
    return (
      <Notice tone="error" eyebrow="Suspended" title="Your profile is hidden from clients.">
        {rejectionReason ?? "Contact support to find out more."}
      </Notice>
    );
  }
  return (
    <Notice
      tone={status === "rejected" ? "error" : "info"}
      eyebrow={status === "rejected" ? "Changes needed" : "Not verified yet"}
      title={status === "rejected" ? "Your last submission needs changes." : "Complete your profile, then submit it for review."}
      actions={
        <Button disabled={!ready || isPending} onClick={() => run(submitForReview)}>
          {isPending ? "Submitting…" : "Submit for review"}
        </Button>
      }
    >
      {status === "rejected" && rejectionReason ? <p className="mb-1 text-ink">&ldquo;{rejectionReason}&rdquo;</p> : null}
      {ready ? "Everything we need is here. Save any changes first." : `Still needed: ${missing.join(", ")}.`}
    </Notice>
  );
}
