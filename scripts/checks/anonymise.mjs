// Phase G: anonymisation before text goes to the LLM. Pure, no network.
// Run: node scripts/checks/anonymise.mjs   (misses are printed as known limits, not hidden)
import { anonymise, deanonymise } from "../../src/lib/ai/anonymise.ts";

// [input, secrets that must not survive, userName?]
const cases = [
  ["Email me at kemi.adeyemi@gmail.com about the lease.", ["kemi.adeyemi@gmail.com"]],
  ["My work address is t.okafor+legal@firm.co.uk", ["t.okafor+legal@firm.co.uk"]],
  ["Call 08031234567 after 5pm.", ["08031234567"]],
  ["My number is 0803 123 4567.", ["0803 123 4567"]],
  ["Reach me on 0803-123-4567 please.", ["0803-123-4567"]],
  ["WhatsApp +2348031234567 any time.", ["+2348031234567"]],
  ["Phone +234 803 123 4567.", ["+234 803 123 4567"]],
  ["My UK number is +44 20 7946 0958.", ["+44 20 7946 0958"]],
  ["Text 09012345678 or 07098765432.", ["09012345678", "07098765432"]],
  ["I live at 12 Adeola Odeku Street, Victoria Island.", ["12 Adeola Odeku Street"]],
  ["The flat is at 4B, Admiralty Way, Lekki.", ["4B, Admiralty Way"]],
  ["Office: No. 7 Bode Thomas St. Surulere", ["No. 7 Bode Thomas St"]],
  ["We are at 23 Isaac John Road, Ikeja GRA.", ["23 Isaac John Road"]],
  ["House 15 Palm Grove Estate in Ikota.", ["15 Palm Grove Estate"]],
  ["Our landlord is Mr Adebayo and he wants us out.", ["Adebayo"]],
  ["Mrs Okonkwo served the notice yesterday.", ["Okonkwo"]],
  ["Chief Emeka Nwosu owns the building.", ["Emeka Nwosu"]],
  ["Dr. Bello signed the agreement.", ["Bello"]],
  ["Barr Funmi Ade drafted it.", ["Funmi Ade"]],
  ["Alhaji Musa Danladi is the property agent.", ["Musa Danladi"]],
  ["My name is Tunde Bakare and I rent a shop.", ["Tunde Bakare"]],
  ["my name is ngozi eze", ["ngozi eze"]],
  ["My landlord Emeka says rent doubles next year.", ["Emeka"]],
  ["My landlord, Chinedu Obi, locked the gate.", ["Chinedu Obi"]],
  ["My employer is Kunle Afolabi and he owes me salary.", ["Kunle Afolabi"]],
  ["I am Yetunde. Can my landlord increase rent?", ["Yetunde"], "Yetunde Ojo"],
  ["Ojo family owns the land, according to my uncle.", ["Ojo"], "Yetunde Ojo"],
  ["Mr Adebayo called me again; Adebayo is threatening me.", ["Adebayo"]],
  ["Send it to ada@example.com or call 08055555555, I'm at 3 Allen Avenue.", ["ada@example.com", "08055555555", "3 Allen Avenue"]],
  ["Chief (Mrs) Folake Adeyemi is the landlady.", ["Folake Adeyemi"]],
  ["My neighbour is Mr. John Doe from 9 Awolowo Road.", ["John Doe", "9 Awolowo Road"]],
  // Known hard cases (names with no cue): reported, not failed.
  ["Adebayo the caretaker keeps coming in without notice.", ["Adebayo"], null, "limit"],
  ["I paid Bisi two years' rent in cash.", ["Bisi"], null, "limit"],
];

// Things that must NOT be changed (legal content stays intact).
const keep = [
  "Section 13 of the Tenancy Law of Lagos State 2011 requires six months' notice.",
  "Under the Land Use Act 1978, Governor's consent is needed.",
  "A yearly tenant paid N1,200,000 in 2024.",
  "The Supreme Court decided in 2019.",
];

let failed = 0;
const limits = [];
for (const [input, secrets, userName, flag] of cases) {
  const { text, map } = anonymise(input, { userName });
  const leaked = secrets.filter((s) => text.toLowerCase().includes(s.toLowerCase()));
  const roundTrip = deanonymise(text, map) === input;
  if (flag === "limit") {
    if (leaked.length) limits.push(`${input}  →  ${text}`);
    continue;
  }
  const pass = leaked.length === 0 && roundTrip;
  if (!pass) failed++;
  console.log(`${pass ? "PASS" : "FAIL"} ${input}${pass ? "" : `\n     → ${text}${roundTrip ? "" : "  (round trip failed)"}`}`);
}
for (const input of keep) {
  const { text } = anonymise(input);
  const pass = text === input;
  if (!pass) failed++;
  console.log(`${pass ? "PASS" : "FAIL"} unchanged: ${input}${pass ? "" : `\n     → ${text}`}`);
}
console.log(`\nKnown limits (${limits.length}):`);
for (const l of limits) console.log(`  - ${l}`);
console.log(failed === 0 ? "\nALL PASS" : `\n${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
