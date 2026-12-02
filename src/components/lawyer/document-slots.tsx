"use client";

import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { StatusTag } from "@/components/app/status-tag";
import { checkFile, uploadToBucket } from "@/components/lawyer/upload";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import {
  uploadLimits,
  verificationDocKinds,
  verificationDocLabels,
  type VerificationDocKind,
} from "@/lib/validation/lawyer";
import { recordVerificationDocument, removeVerificationDocument } from "@/server/actions/lawyer-profile";

type Doc = { kind: VerificationDocKind; fileName: string; uploadedAt: string };

/** Three upload slots for verification documents. Files go to a private bucket. */
export function DocumentSlots({ documents, locked }: { documents: Doc[]; locked: boolean }) {
  return (
    <ul className="grid gap-px border border-ink/10 bg-ink/10 md:grid-cols-3">
      {verificationDocKinds.map((kind) => (
        <DocumentSlot key={kind} kind={kind} doc={documents.find((d) => d.kind === kind)} locked={locked} />
      ))}
    </ul>
  );
}

function DocumentSlot({ kind, doc, locked }: { kind: VerificationDocKind; doc?: Doc; locked: boolean }) {
  const meta = verificationDocLabels[kind];
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [isPending, startTransition] = useTransition();
  const working = busy || isPending;

  async function onFile(file: File) {
    const problem = checkFile(file, uploadLimits.document);
    if (problem) return toast.error(problem);
    setBusy(true);
    const uploaded = await uploadToBucket("verification-docs", kind, file);
    if ("error" in uploaded) {
      setBusy(false);
      return toast.error(uploaded.error);
    }
    startTransition(async () => {
      const result = await recordVerificationDocument({ kind, path: uploaded.path, fileName: file.name.slice(0, 200) });
      setBusy(false);
      if (result.status === "error") toast.error(result.message);
      else toast.success(result.message);
    });
  }

  return (
    <li className="flex flex-col gap-4 bg-paper p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[0.9375rem] text-ink">{meta.label}</p>
        {doc ? <StatusTag tone="lime">Uploaded</StatusTag> : meta.required ? <StatusTag tone="sun">Required</StatusTag> : <StatusTag>Optional</StatusTag>}
      </div>
      <p className="text-xs text-ink/60">{meta.hint}</p>
      {doc ? (
        <p className="truncate font-mono text-[0.6875rem] text-ink/65" title={doc.fileName}>
          {doc.fileName} · {formatDate(doc.uploadedAt)}
        </p>
      ) : null}
      <div className="mt-auto flex flex-wrap gap-2">
        <input
          ref={input}
          type="file"
          accept={uploadLimits.document.types.join(",")}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void onFile(file);
          }}
        />
        <Button type="button" size="sm" variant={doc ? "outline" : "default"} disabled={working || locked} onClick={() => input.current?.click()}>
          {working ? "Uploading…" : doc ? "Replace" : "Upload"}
          <span className="sr-only"> {meta.label}</span>
        </Button>
        {doc ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={working || locked}
            onClick={() =>
              startTransition(async () => {
                const r = await removeVerificationDocument(kind);
                if (r.status === "error") toast.error(r.message);
              })
            }
          >
            Remove<span className="sr-only"> {meta.label}</span>
          </Button>
        ) : null}
      </div>
    </li>
  );
}
