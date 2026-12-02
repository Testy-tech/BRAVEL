// Phase B: lawyer profiles and verification.
import { admin, check, cleanup, expectError, expectOk, makeUser, summary } from "./lib.mjs";

console.log("Phase B checks: lawyer profiles and verification");
try {
  const lawyer = await makeUser("lawyer", "Ada Lawyer");
  const other = await makeUser("lawyer", "Bola Lawyer");
  const client = await makeUser("client", "Chi Client");
  const adminUser = await makeUser("platform_admin", "Dee Admin");
  const { data: lagos } = await admin.from("jurisdictions").select("id").eq("code", "NG-LA").single();
  const { data: area } = await admin.from("practice_areas").select("id").eq("slug", "tenancy").single();

  await check("practice areas are readable", async () => (await client.client.from("practice_areas").select("id")).data.length >= 10);
  await check("a client cannot create a lawyer profile", async () => expectError(await client.client.from("lawyer_profiles").insert({ id: client.id })));
  await check("a lawyer can create their own profile", async () => expectOk(await lawyer.client.from("lawyer_profiles").insert({ id: lawyer.id, headline: "Tenancy lawyer" })));
  await check("insert forces draft status", async () => (await admin.from("lawyer_profiles").select("verification_status").eq("id", lawyer.id).single()).data.verification_status === "draft");
  await check("a lawyer cannot create a profile for someone else", async () => expectError(await lawyer.client.from("lawyer_profiles").insert({ id: other.id })));
  await check("a lawyer cannot verify themselves", async () => expectError(await lawyer.client.from("lawyer_profiles").update({ verification_status: "verified" }).eq("id", lawyer.id), "42501"));
  await check("a lawyer cannot submit an incomplete profile", async () => expectError(await lawyer.client.from("lawyer_profiles").update({ verification_status: "pending" }).eq("id", lawyer.id), "23514"));
  await check("a lawyer cannot set verified_at", async () => {
    await lawyer.client.from("lawyer_profiles").update({ verified_at: new Date().toISOString(), verification_expires_at: "2099-01-01" }).eq("id", lawyer.id);
    const { data } = await admin.from("lawyer_profiles").select("verified_at, verification_expires_at").eq("id", lawyer.id).single();
    return data.verified_at === null && data.verification_expires_at === null;
  });

  // Complete the profile.
  await lawyer.client.from("lawyer_profiles").update({ enrolment_number: `SCN${Date.now()}`, year_of_call: 2015 }).eq("id", lawyer.id);
  await lawyer.client.from("lawyer_jurisdictions").insert({ lawyer_id: lawyer.id, jurisdiction_id: lagos.id });
  await lawyer.client.from("lawyer_practice_areas").insert({ lawyer_id: lawyer.id, practice_area_id: area.id });
  const blob = new Blob(["%PDF-1.4 check"], { type: "application/pdf" });
  for (const kind of ["call_certificate", "practising_fee_receipt"]) {
    const path = `${lawyer.id}/${kind}-check.pdf`;
    await check(`a lawyer can upload ${kind} to their own folder`, async () => expectOk(await lawyer.client.storage.from("verification-docs").upload(path, blob, { contentType: "application/pdf" })));
    await lawyer.client.from("verification_documents").insert({ lawyer_id: lawyer.id, kind, storage_path: path, file_name: `${kind}.pdf` });
  }
  await check("a lawyer cannot upload into another lawyer's folder", async () => expectError(await lawyer.client.storage.from("verification-docs").upload(`${other.id}/x.pdf`, blob, { contentType: "application/pdf" })));
  await check("a client cannot read verification documents", async () => {
    const r = await client.client.storage.from("verification-docs").createSignedUrl(`${lawyer.id}/call_certificate-check.pdf`, 60);
    return Boolean(r.error);
  });
  await check("another lawyer cannot read the documents table", async () => (await other.client.from("verification_documents").select("id").eq("lawyer_id", lawyer.id)).data.length === 0);

  await check("a complete profile can be submitted", async () => expectOk(await lawyer.client.from("lawyer_profiles").update({ verification_status: "pending" }).eq("id", lawyer.id)));
  await check("a client cannot read lawyer_profiles directly", async () => (await client.client.from("lawyer_profiles").select("id")).data.length === 0);
  await check("the public profile is hidden before verification", async () => (await client.client.rpc("public_lawyer_profile", { p_id: lawyer.id })).data.length === 0);
  await check("a lawyer cannot call admin_set_verification", async () => expectError(await lawyer.client.rpc("admin_set_verification", { p_lawyer_id: lawyer.id, p_status: "verified" }), "42501"));
  await check("an admin can read the pending profile", async () => (await adminUser.client.from("lawyer_profiles").select("id").eq("id", lawyer.id)).data.length === 1);
  await check("an admin can read the documents", async () => expectOk(await adminUser.client.storage.from("verification-docs").createSignedUrl(`${lawyer.id}/call_certificate-check.pdf`, 60)));
  await check("rejecting needs a reason", async () => expectError(await adminUser.client.rpc("admin_set_verification", { p_lawyer_id: lawyer.id, p_status: "rejected" })));
  await check("an admin can verify", async () => expectOk(await adminUser.client.rpc("admin_set_verification", { p_lawyer_id: lawyer.id, p_status: "verified" })));
  await check("verification is logged", async () => (await admin.from("admin_actions").select("id").eq("target_id", lawyer.id)).data.length === 1);
  await check("verified profiles get a 12-month expiry", async () => {
    const { data } = await admin.from("lawyer_profiles").select("verification_expires_at").eq("id", lawyer.id).single();
    const months = (new Date(data.verification_expires_at) - Date.now()) / (30 * 24 * 3600 * 1000);
    return months > 11.5 && months < 12.5;
  });
  await check("clients see the public profile once verified", async () => {
    const { data } = await client.client.rpc("public_lawyer_profile", { p_id: lawyer.id });
    return data.length === 1 && data[0].full_name === "Ada Lawyer" && !("phone" in data[0]) && !("enrolment_number" in data[0]);
  });
  await check("changing the enrolment number sends it back to pending", async () => {
    await lawyer.client.from("lawyer_profiles").update({ enrolment_number: `SCN${Date.now()}X` }).eq("id", lawyer.id);
    return (await admin.from("lawyer_profiles").select("verification_status").eq("id", lawyer.id).single()).data.verification_status === "pending";
  });
  await adminUser.client.rpc("admin_set_verification", { p_lawyer_id: lawyer.id, p_status: "verified" });
  await check("changing the name sends it back to pending", async () => {
    await lawyer.client.from("profiles").update({ full_name: "Ada Renamed" }).eq("id", lawyer.id);
    return (await admin.from("lawyer_profiles").select("verification_status").eq("id", lawyer.id).single()).data.verification_status === "pending";
  });
  await check("a lawyer cannot read admin_actions", async () => (await lawyer.client.from("admin_actions").select("id")).data.length === 0);

  await admin.storage.from("verification-docs").remove([`${lawyer.id}/call_certificate-check.pdf`, `${lawyer.id}/practising_fee_receipt-check.pdf`]);
} finally {
  await cleanup();
}
summary("Phase B");
