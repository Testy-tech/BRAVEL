"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { respondToRequest } from "@/server/actions/requests";

/** Accept, or decline with an optional reason the client will see. */
export function RespondActions({ recipientId }: { recipientId: string }) {
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("");
  const [isPending, startTransition] = useTransition();

  function answer(accept: boolean) {
    startTransition(async () => {
      const r = await respondToRequest({ recipientId, accept, reason });
      if (r.status === "error") toast.error(r.message);
      else {
        toast.success(r.message);
        setDeclining(false);
      }
    });
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button size="lg" disabled={isPending} onClick={() => answer(true)}>
        {isPending && !declining ? "Saving…" : "Accept"}
      </Button>
      <Button size="lg" variant="outline" disabled={isPending} onClick={() => setDeclining(true)}>
        Decline
      </Button>
      <Dialog open={declining} onOpenChange={setDeclining}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Decline this request?</DialogTitle>
            <DialogDescription>The client will see that you declined, so they can choose someone else.</DialogDescription>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="decline-reason">Reason (optional)</FieldLabel>
            <Textarea id="decline-reason" rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. I don't take on matters outside Lagos Island." />
            <FieldDescription>Shown to the client. Be kind and brief.</FieldDescription>
          </Field>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeclining(false)}>
              Cancel
            </Button>
            <Button disabled={isPending} onClick={() => answer(false)}>
              {isPending ? "Saving…" : "Decline"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
