// Phase C: lawyer directory and matching.
import { admin, check, cleanup, jurisdictionId, makeUser, practiceAreaId, seedLawyer, summary } from "./lib.mjs";

console.log("Phase C checks: directory and matching");
try {
  const client = await makeUser("client", "Chi Client");
  const tag = Date.now().toString(36);
  const lagos = await seedLawyer({ name: `Lagos Lawyer ${tag}`, jurisdictions: ["NG-LA"] });
  const lagosYoruba = await seedLawyer({ name: `Lagos Yoruba ${tag}`, jurisdictions: ["NG-LA"], languages: ["English", "Yoruba"] });
  const national = await seedLawyer({ name: `Nigeria Lawyer ${tag}`, jurisdictions: ["NG"] });
  const abuja = await seedLawyer({ name: `Abuja Lawyer ${tag}`, jurisdictions: ["NG-FC"] });
  const pending = await seedLawyer({ name: `Pending Lawyer ${tag}`, status: "pending" });
  const closed = await seedLawyer({ name: `Closed Lawyer ${tag}`, accepting: false });
  const expired = await seedLawyer({ name: `Expired Lawyer ${tag}` });
  await admin.from("lawyer_profiles").update({ verification_expires_at: new Date(Date.now() - 864e5).toISOString() }).eq("id", expired.id);
  const otherArea = await seedLawyer({ name: `Family Lawyer ${tag}`, areas: ["family"] });
  const mine = new Set([lagos, lagosYoruba, national, abuja, pending, closed, expired, otherArea].map((u) => u.id));

  const LA = await jurisdictionId("NG-LA");
  const NG = await jurisdictionId("NG");
  const tenancy = await practiceAreaId("tenancy");
  const run = async (args) => {
    const { data, error } = await client.client.rpc("match_lawyers", { p_limit: 60, ...args });
    if (error) throw error;
    return data.filter((r) => mine.has(r.id));
  };

  const lagosTenancy = await run({ p_jurisdiction_id: LA, p_practice_area_id: tenancy });
  const lagosIds = lagosTenancy.map((r) => r.id);
  await check("verified, accepting, in-scope lawyers appear", () => [lagos.id, lagosYoruba.id, national.id].every((id) => lagosIds.includes(id)));
  await check("pending lawyers do not appear", () => !lagosIds.includes(pending.id));
  await check("lawyers not accepting clients do not appear", () => !lagosIds.includes(closed.id));
  await check("expired verification does not appear", () => !lagosIds.includes(expired.id));
  await check("other practice areas are filtered out", () => !lagosIds.includes(otherArea.id));
  await check("another region does not appear for a Lagos query", () => !lagosIds.includes(abuja.id));
  await check("a Lagos lawyer ranks above a Nigeria-only lawyer", () => lagosIds.indexOf(lagos.id) < lagosIds.indexOf(national.id));
  await check("results say why they matched", () => lagosTenancy.find((r) => r.id === national.id).scope_rank === 1 && lagosTenancy.find((r) => r.id === lagos.id).scope_rank === 0);

  const yoruba = (await run({ p_jurisdiction_id: LA, p_practice_area_id: tenancy, p_language: "yoruba" })).map((r) => r.id);
  await check("a language match ranks first within the same scope", () => yoruba.indexOf(lagosYoruba.id) < yoruba.indexOf(lagos.id));

  const country = (await run({ p_jurisdiction_id: NG, p_practice_area_id: tenancy })).map((r) => r.id);
  await check("a country query includes every region of the country", () => [lagos.id, abuja.id, national.id].every((id) => country.includes(id)));
  await check("a country query ranks country-wide lawyers first", () => country.indexOf(national.id) < country.indexOf(lagos.id));

  const any = (await run({ p_jurisdiction_id: LA })).map((r) => r.id);
  await check("no practice area means any area", () => any.includes(otherArea.id));

  await check("results carry no private fields", async () => {
    const { data } = await client.client.rpc("match_lawyers", { p_jurisdiction_id: LA, p_limit: 60 });
    const text = JSON.stringify(data);
    return data.length > 0 && !/phone|contact_email|enrolment|private-|\+234 800/.test(text);
  });
  await check("signed-out callers get nothing", async () => {
    const { createClient } = await import("@supabase/supabase-js");
    const anon = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
    const r = await anon.rpc("match_lawyers", { p_jurisdiction_id: LA });
    return Boolean(r.error) || r.data.length === 0;
  });
} finally {
  await cleanup();
}
summary("Phase C");
