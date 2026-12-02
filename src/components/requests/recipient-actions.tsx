"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/requests/confirm-dialog";
import { ConsentBox } from "@/components/requests/consent-box";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { routes } from "@/config/site";
import { consentWording } from "@/lib/consent";
import type { RecipientStatus } from "@/lib/requests";
import { confirmConnection, withdrawConsent } from "@/server/actions/requests";

type Props = {
  recipientId: string;
  lawyerName: string;
  status: RecipientStatus;
  summaryConsentId: string | null;
  requestOpen: boolean;
};

/** Per-lawyer actions on the client's request: connect after acceptance, or stop sharing. */
export function RecipientActions({ recipientId, lawyerName, status, summaryConsentId, requestOpen }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [consent, setConsent] = useState(false);
  const [isPending, startTransition] = useTransition();
  if (!requestOpen) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {status === "accepted" ? (
        <>
          <Button size="sm" onClick={() => setOpen(true)}>
            Connect with {lawyerName.split(" ")[0]}
          </Button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Connect with {lawyerName}?</DialogTitle>
                <DialogDescription>{lawyerName} accepted your request.</DialogDescription>
              </DialogHeader>
              <ConsentBox
                id={`consent-contact-${recipientId}`}
                title={consentWording.contactDetails.title}
                text={consentWording.contactDetails.text}
                checkbox={consentWording.contactDetails.checkbox}
                version={consentWording.contactDetails.version}
                checked={consent}
                onCheckedChange={setConsent}
              />
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)}>
                  Not now
                </Button>
                <Button
                  disabled={!consent || isPending}
                  onClick={() =>
                    startTransition(async () => {
                      const r = await confirmConnection({ recipientId, consent, consentVersion: consentWording.contactDetails.version });
                      if (r.status === "error") return void toast.error(r.message);
                      toast.success("You're connected.");
                      router.push(`${routes.connections}/${r.connectionId}`);
                    })
                  }
                >
                  {isPending ? "Connecting…" : "Share and connect"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
      ) : null}
      {summaryConsentId && (status === "sent" || status === "viewed" || status === "accepted") ? (
        <ConfirmDialog
          trigger={
            <Button size="sm" variant="ghost">
              Stop sharing<span className="sr-only"> with {lawyerName}</span>
            </Button>
          }
          title={`Stop sharing with ${lawyerName}?`}
          description="They will no longer see your summary, and can't accept this request."
          confirmLabel="Stop sharing"
          destructive
          action={() => withdrawConsent(summaryConsentId)}
        />
      ) : null}
    </div>
  );
}
