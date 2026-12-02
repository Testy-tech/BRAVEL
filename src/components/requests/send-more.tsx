"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Notice } from "@/components/app/notice";
import { ConsentBox } from "@/components/requests/consent-box";
import { ShortlistPicker } from "@/components/requests/shortlist-picker";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { consentWording } from "@/lib/consent";
import type { RequestDetails } from "@/lib/validation/requests";
import { previewShortlist, sendToMoreLawyers } from "@/server/actions/requests";
import type { DirectoryLawyer } from "@/server/queries/directory";

type Props = { requestId: string; details: RequestDetails; exclude: string[]; slots: number };

/** Send an open request to more lawyers (up to three open at a time). */
export function SendMore({ requestId, details, exclude, slots }: Props) {
  const [open, setOpen] = useState(false);
  const [lawyers, setLawyers] = useState<DirectoryLawyer[] | null>(null);
  const [chosen, setChosen] = useState<string[]>([]);
  const [consent, setConsent] = useState(false);
  const [isPending, startTransition] = useTransition();

  function start() {
    setOpen(true);
    setChosen([]);
    setConsent(false);
    startTransition(async () => {
      const r = await previewShortlist(details, exclude);
      if (r.status === "error") toast.error(r.message);
      else setLawyers(r.lawyers);
    });
  }

  return (
    <>
      <Button variant="outline" onClick={start}>
        Send to more lawyers
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Send to more lawyers</DialogTitle>
            <DialogDescription>
              You can choose {slots} more. They see the same summary, without your name or contact details.
            </DialogDescription>
          </DialogHeader>
          {lawyers === null ? (
            <p className="text-sm text-ink/60">Finding lawyers…</p>
          ) : lawyers.length === 0 ? (
            <Notice title="No other verified lawyer covers this yet." />
          ) : (
            <ShortlistPicker lawyers={lawyers} value={chosen} onChange={setChosen} max={slots} />
          )}
          <ConsentBox
            id="consent-more"
            title={consentWording.summary.title}
            text={consentWording.summary.text}
            checkbox={consentWording.summary.checkbox}
            version={consentWording.summary.version}
            checked={consent}
            onCheckedChange={setConsent}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!consent || chosen.length === 0 || isPending}
              onClick={() =>
                startTransition(async () => {
                  const r = await sendToMoreLawyers({ requestId, lawyerIds: chosen, consent, consentVersion: consentWording.summary.version });
                  if (r.status === "error") toast.error(r.message);
                  else {
                    toast.success(r.message);
                    setOpen(false);
                  }
                })
              }
            >
              {isPending ? "Sending…" : "Send"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
