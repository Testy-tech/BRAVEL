"use client";

import { createClient } from "@/lib/supabase/client";

type Limits = { maxBytes: number; types: readonly string[] };

const extensionFor: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
};

/** Checks a file against the limits. Returns an error message or null. */
export function checkFile(file: File, limits: Limits): string | null {
  if (!limits.types.includes(file.type)) return "Use a PDF, JPG or PNG file.";
  if (file.size > limits.maxBytes) return `Files must be ${Math.round(limits.maxBytes / 1024 / 1024)} MB or smaller.`;
  return null;
}

/**
 * Uploads straight to Supabase Storage under the user's own folder (or `folder`) (storage policies
 * enforce the folder, size and type). Returns the object path for the server action to record.
 */
export async function uploadToBucket(bucket: string, prefix: string, file: File, folder?: string): Promise<{ path: string } | { error: string }> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Your session has expired. Please sign in again." };
  const ext = extensionFor[file.type] ?? "bin";
  // Defaults to the user's own folder; message attachments use the connection's folder.
  const path = `${folder ?? user.id}/${prefix}-${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type, upsert: false });
  if (error) return { error: "The upload failed. Please try again." };
  return { path };
}
