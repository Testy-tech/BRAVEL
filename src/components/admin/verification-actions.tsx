"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import type { VerificationStatus } from "@/lib/lawyer";
import { setLawyerVerification } from "@/server/actions/admin-lawyers";

type Decision = "verified" | "rejected" | "suspended";

const copy: Record<Decision, { button: string; title: string; description: string; confirm: string }> = {
  verified: { button: "Approve", title: "Approve this lawyer?", description: "They will appear to clients for 12 months.", confirm: "Approve" },
  rejected: { button: "Request changes", title: "Send back for changes", description: "The lawyer sees your reason and can resubmit.", confirm: "Send back" },
  suspended: { button: "Suspend", title: "Suspend this lawyer?", description: "Their profile is hidden from clients straight away.", confirm: "Suspend" },
};

export function VerificationActions({ lawyerId, status }: { lawyerId: string; status: VerificationStatus }) {
  const [open, setOpen] = useState<Decision | null>(null);
  const [reason, setReason] = useState("");
  const [isPending, startTransition] = useTransition();
  const options: Decision[] = status === "verified" ? ["suspended"] : status === "suspended" ? ["verified"] : ["verified", "rejected", "suspended"];

  function confirm() {
    if (!open) return;
    startTransition(async () => {
      const r = await setLawyerVerification({ lawyerId, status: open, reason: reason || undefined });
      if (r.status === "error") toast.error(r.message);
      else {
        toast.success(r.message);
        setOpen(null);
        setReason("");
      }
    });
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {options.map((d) => (
          <Button key={d} variant={d === "verified" ? "default" : d === "suspended" ? "destructive" : "outline"} onClick={() => setOpen(d)}>
            {copy[d].button}
          </Button>
        ))}
      </div>
      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent>
          {open ? (
            <>
              <DialogHeader>
                <DialogTitle>{copy[open].title}</DialogTitle>
                <DialogDescription>{copy[open].description}</DialogDescription>
              </DialogHeader>
              {open !== "verified" ? (
                <Field>
                  <FieldLabel htmlFor="reason">Reason</FieldLabel>
                  <Textarea id="reason" rows={4} maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} />
                  <FieldDescription>The lawyer will see this.</FieldDescription>
                </Field>
              ) : null}
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(null)}>
                  Cancel
                </Button>
                <Button variant={open === "suspended" ? "destructive" : "default"} disabled={isPending} onClick={confirm}>
                  {isPending ? "Saving…" : copy[open].confirm}
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
