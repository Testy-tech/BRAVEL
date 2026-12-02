"use client";

import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { checkFile, uploadToBucket } from "@/components/lawyer/upload";
import { Button } from "@/components/ui/button";
import { getInitials } from "@/lib/initials";
import { uploadLimits } from "@/lib/validation/lawyer";
import { recordProfilePhoto } from "@/server/actions/lawyer-profile";

/** Square profile photo (cropped with object-cover) with an upload button. */
export function PhotoUploader({ photoUrl, name }: { photoUrl: string | null; name: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  async function onFile(file: File) {
    const problem = checkFile(file, uploadLimits.photo);
    if (problem) return toast.error(problem.replace("PDF, ", ""));
    setPreview(URL.createObjectURL(file));
    setBusy(true);
    const uploaded = await uploadToBucket("lawyer-photos", "photo", file);
    if ("error" in uploaded) {
      setBusy(false);
      setPreview(null);
      return toast.error(uploaded.error);
    }
    startTransition(async () => {
      const r = await recordProfilePhoto({ path: uploaded.path });
      setBusy(false);
      if (r.status === "error") toast.error(r.message);
      else toast.success(r.message);
    });
  }

  const src = preview ?? photoUrl;
  return (
    <div className="flex items-center gap-5">
      <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden bg-ink text-2xl text-paper">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element -- user upload from Supabase Storage
          <img src={src} alt="" className="size-full object-cover" />
        ) : (
          <span className="font-mono">{getInitials(name)}</span>
        )}
      </div>
      <div className="flex flex-col items-start gap-2">
        <input
          ref={input}
          type="file"
          accept={uploadLimits.photo.types.join(",")}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void onFile(file);
          }}
        />
        <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => input.current?.click()}>
          {busy ? "Uploading…" : src ? "Change photo" : "Add a photo"}
        </Button>
        <p className="text-xs text-ink/55">Square works best. JPG, PNG or WebP, up to 5 MB.</p>
      </div>
    </div>
  );
}
