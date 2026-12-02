"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";

import { routes } from "@/config/site";
import { actionError, actionSuccess, type ActionResult } from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";
import {
  lawyerProfileSchema,
  recordDocumentSchema,
  recordPhotoSchema,
  submissionGapLabels,
  type LawyerProfileInput,
} from "@/lib/validation/lawyer";

async function getLawyer() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(routes.signIn);
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (!profile || !["lawyer", "firm_admin"].includes(profile.role)) {
    throw new Error("Only lawyers can manage a lawyer profile.");
  }
  return { supabase, userId: user.id };
}

/** Creates the row on first use (RLS checks the role). */
async function ensureRow(supabase: Awaited<ReturnType<typeof createClient>>, userId: string) {
  const { error } = await supabase.from("lawyer_profiles").upsert({ id: userId }, { onConflict: "id", ignoreDuplicates: true });
  return error;
}

export async function saveLawyerProfile(input: LawyerProfileInput): Promise<ActionResult> {
  const parsed = lawyerProfileSchema.safeParse(input);
  if (!parsed.success) return actionError(parsed.error.issues[0]?.message ?? "Please check the form.");
  const v = parsed.data;
  const { supabase, userId } = await getLawyer();

  if (await ensureRow(supabase, userId)) return actionError("We could not create your profile. Please try again.");

  // Only active, selectable jurisdictions and practice areas.
  const [{ data: validJ }, { data: validA }] = await Promise.all([
    v.jurisdictionIds.length
      ? supabase.from("jurisdictions").select("id, has_regions, level").in("id", v.jurisdictionIds)
      : Promise.resolve({ data: [] as { id: string; has_regions: boolean; level: string }[] }),
    v.practiceAreaIds.length
      ? supabase.from("practice_areas").select("id").in("id", v.practiceAreaIds)
      : Promise.resolve({ data: [] as { id: string }[] }),
  ]);
  const jurisdictionIds = (validJ ?? []).map((j) => j.id);
  const practiceAreaIds = (validA ?? []).map((a) => a.id);

  const { error } = await supabase
    .from("lawyer_profiles")
    .update({
      headline: v.headline,
      bio: v.bio,
      year_of_call: v.yearOfCall,
      languages: v.languages.length ? Array.from(new Set(v.languages)) : ["English"],
      firm_name: v.firmName,
      office_city: v.officeCity,
      consultation_note: v.consultationNote,
      accepting_clients: v.acceptingClients,
      phone: v.phone,
      contact_email: v.contactEmail,
      enrolment_number: v.enrolmentNumber,
      nba_branch: v.nbaBranch,
    })
    .eq("id", userId);
  if (error) {
    if (error.code === "23505") return actionError("That enrolment number is already registered to another account.");
    return actionError("We could not save your profile. Please try again.");
  }

  // Replace the link rows.
  await supabase.from("lawyer_jurisdictions").delete().eq("lawyer_id", userId);
  if (jurisdictionIds.length) {
    await supabase.from("lawyer_jurisdictions").insert(jurisdictionIds.map((id) => ({ lawyer_id: userId, jurisdiction_id: id })));
  }
  await supabase.from("lawyer_practice_areas").delete().eq("lawyer_id", userId);
  if (practiceAreaIds.length) {
    await supabase.from("lawyer_practice_areas").insert(practiceAreaIds.map((id) => ({ lawyer_id: userId, practice_area_id: id })));
  }

  refresh();
  return actionSuccess("Profile saved.");
}

/** Called after the browser uploaded a file to the private bucket under the user's folder. */
export async function recordVerificationDocument(input: unknown): Promise<ActionResult> {
  const parsed = recordDocumentSchema.safeParse(input);
  if (!parsed.success) return actionError("That upload could not be recorded.");
  const { kind, path, fileName } = parsed.data;
  const { supabase, userId } = await getLawyer();
  if (!path.startsWith(`${userId}/`) || path.includes("..")) return actionError("That upload could not be recorded.");

  // Confirm the object really exists in the user's folder.
  const folder = path.slice(0, path.lastIndexOf("/"));
  const name = path.slice(path.lastIndexOf("/") + 1);
  const { data: listed } = await supabase.storage.from("verification-docs").list(folder, { search: name, limit: 1 });
  if (!listed?.some((o) => o.name === name)) return actionError("We could not find that upload. Please try again.");

  if (await ensureRow(supabase, userId)) return actionError("We could not create your profile. Please try again.");

  const { data: previous } = await supabase
    .from("verification_documents")
    .select("storage_path")
    .eq("lawyer_id", userId)
    .eq("kind", kind)
    .maybeSingle();

  const { error } = await supabase
    .from("verification_documents")
    .upsert({ lawyer_id: userId, kind, storage_path: path, file_name: fileName, uploaded_at: new Date().toISOString() }, { onConflict: "lawyer_id,kind" });
  if (error) return actionError("We could not save that document. Please try again.");

  if (previous?.storage_path && previous.storage_path !== path) {
    await supabase.storage.from("verification-docs").remove([previous.storage_path]);
  }
  refresh();
  return actionSuccess("Document uploaded.");
}

export async function removeVerificationDocument(kind: string): Promise<ActionResult> {
  const parsed = recordDocumentSchema.shape.kind.safeParse(kind);
  if (!parsed.success) return actionError("Unknown document.");
  const { supabase, userId } = await getLawyer();
  const { data: doc } = await supabase
    .from("verification_documents")
    .select("storage_path")
    .eq("lawyer_id", userId)
    .eq("kind", parsed.data)
    .maybeSingle();
  if (!doc) return actionSuccess("Removed.");
  await supabase.from("verification_documents").delete().eq("lawyer_id", userId).eq("kind", parsed.data);
  await supabase.storage.from("verification-docs").remove([doc.storage_path]);
  refresh();
  return actionSuccess("Document removed.");
}

export async function recordProfilePhoto(input: unknown): Promise<ActionResult> {
  const parsed = recordPhotoSchema.safeParse(input);
  if (!parsed.success) return actionError("That photo could not be saved.");
  const { supabase, userId } = await getLawyer();
  const { path } = parsed.data;
  if (!path.startsWith(`${userId}/`) || path.includes("..")) return actionError("That photo could not be saved.");
  if (await ensureRow(supabase, userId)) return actionError("We could not create your profile. Please try again.");

  const { data: lp } = await supabase.from("lawyer_profiles").select("photo_path").eq("id", userId).maybeSingle();
  const { error } = await supabase.from("lawyer_profiles").update({ photo_path: path }).eq("id", userId);
  if (error) return actionError("We could not save your photo. Please try again.");
  if (lp?.photo_path && lp.photo_path !== path) await supabase.storage.from("lawyer-photos").remove([lp.photo_path]);
  refresh();
  return actionSuccess("Photo updated.");
}

export async function submitForReview(): Promise<ActionResult> {
  const { supabase, userId } = await getLawyer();
  const { data: gaps } = await supabase.rpc("lawyer_submission_gaps", { p_lawyer_id: userId });
  if (gaps && gaps.length > 0) {
    return actionError(`Before you submit, add ${gaps.map((g) => submissionGapLabels[g] ?? g).join(", ")}.`);
  }
  const { error } = await supabase.from("lawyer_profiles").update({ verification_status: "pending" }).eq("id", userId);
  if (error) return actionError("We could not submit your profile. Please try again.");
  refresh();
  return actionSuccess("Submitted. We'll review your documents and let you know.");
}

export async function withdrawSubmission(): Promise<ActionResult> {
  const { supabase, userId } = await getLawyer();
  const { error } = await supabase.from("lawyer_profiles").update({ verification_status: "draft" }).eq("id", userId);
  if (error) return actionError("We could not withdraw your submission. Please try again.");
  refresh();
  return actionSuccess("Submission withdrawn. You can edit and submit again.");
}
