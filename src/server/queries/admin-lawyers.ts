import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { VerificationStatus } from "@/lib/lawyer";
import { requirePlatformAdmin } from "@/server/queries/profile";

export type AdminLawyerRow = {
  id: string;
  name: string;
  headline: string | null;
  enrolmentNumber: string | null;
  status: VerificationStatus;
  submittedAt: string | null;
  verifiedAt: string | null;
  expiresAt: string | null;
};

export const adminLawyerTabs = ["pending", "verified", "rejected", "suspended", "expiring", "draft"] as const;
export type AdminLawyerTab = (typeof adminLawyerTabs)[number];

/** Verification queue. Reads profiles through the service role (admins can't read other profiles via RLS). */
export async function listLawyersForReview(tab: AdminLawyerTab): Promise<{ rows: AdminLawyerRow[]; counts: Record<AdminLawyerTab, number> }> {
  await requirePlatformAdmin();
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("lawyer_profiles")
    .select("id, headline, enrolment_number, verification_status, submitted_at, verified_at, verification_expires_at, profiles!lawyer_profiles_id_fkey(full_name)")
    .order("submitted_at", { ascending: true, nullsFirst: false });
  if (error) throw new Error(`Could not load lawyers: ${error.message}`);

  const soon = Date.now() + 30 * 24 * 3600 * 1000;
  const all: (AdminLawyerRow & { expiring: boolean })[] = data.map((r) => ({
    id: r.id,
    name: r.profiles?.full_name ?? "Unnamed lawyer",
    headline: r.headline,
    enrolmentNumber: r.enrolment_number,
    status: r.verification_status,
    submittedAt: r.submitted_at,
    verifiedAt: r.verified_at,
    expiresAt: r.verification_expires_at,
    expiring: r.verification_status === "verified" && !!r.verification_expires_at && new Date(r.verification_expires_at).getTime() < soon,
  }));

  const counts = Object.fromEntries(adminLawyerTabs.map((t) => [t, 0])) as Record<AdminLawyerTab, number>;
  for (const r of all) {
    counts[r.status] += 1;
    if (r.expiring) counts.expiring += 1;
  }
  const rows = all.filter((r) => (tab === "expiring" ? r.expiring : r.status === tab));
  return { rows, counts };
}

export type AdminLawyerDetail = AdminLawyerRow & {
  email: string | null;
  bio: string | null;
  yearOfCall: number | null;
  firmName: string | null;
  officeCity: string | null;
  nbaBranch: string | null;
  phone: string | null;
  contactEmail: string | null;
  languages: string[];
  rejectionReason: string | null;
  jurisdictionIds: string[];
  practiceAreaIds: string[];
  documents: { kind: string; fileName: string; uploadedAt: string; url: string | null }[];
  actions: { action: string; reason: string | null; createdAt: string }[];
};

export async function getLawyerForReview(id: string): Promise<AdminLawyerDetail | null> {
  await requirePlatformAdmin();
  const admin = createAdminClient();
  const supabase = await createClient();
  const { data: lp } = await admin
    .from("lawyer_profiles")
    .select("*, profiles!lawyer_profiles_id_fkey(full_name)")
    .eq("id", id)
    .maybeSingle();
  if (!lp) return null;

  const [{ data: user }, { data: js }, { data: pas }, { data: docs }, { data: actions }] = await Promise.all([
    admin.auth.admin.getUserById(id),
    admin.from("lawyer_jurisdictions").select("jurisdiction_id").eq("lawyer_id", id),
    admin.from("lawyer_practice_areas").select("practice_area_id").eq("lawyer_id", id),
    admin.from("verification_documents").select("kind, file_name, uploaded_at, storage_path").eq("lawyer_id", id),
    admin.from("admin_actions").select("action, reason, created_at").eq("target_id", id).order("created_at", { ascending: false }).limit(20),
  ]);

  // Signed URLs through the admin's own session (storage policy allows platform admins), 60 seconds.
  const documents = await Promise.all(
    (docs ?? []).map(async (d) => {
      const { data } = await supabase.storage.from("verification-docs").createSignedUrl(d.storage_path, 60);
      return { kind: d.kind, fileName: d.file_name, uploadedAt: d.uploaded_at, url: data?.signedUrl ?? null };
    }),
  );

  return {
    id: lp.id,
    name: lp.profiles?.full_name ?? "Unnamed lawyer",
    email: user.user?.email ?? null,
    headline: lp.headline,
    bio: lp.bio,
    enrolmentNumber: lp.enrolment_number,
    status: lp.verification_status,
    submittedAt: lp.submitted_at,
    verifiedAt: lp.verified_at,
    expiresAt: lp.verification_expires_at,
    yearOfCall: lp.year_of_call,
    firmName: lp.firm_name,
    officeCity: lp.office_city,
    nbaBranch: lp.nba_branch,
    phone: lp.phone,
    contactEmail: lp.contact_email,
    languages: lp.languages,
    rejectionReason: lp.rejection_reason,
    jurisdictionIds: (js ?? []).map((r) => r.jurisdiction_id),
    practiceAreaIds: (pas ?? []).map((r) => r.practice_area_id),
    documents,
    actions: (actions ?? []).map((a) => ({ action: a.action, reason: a.reason, createdAt: a.created_at })),
  };
}
