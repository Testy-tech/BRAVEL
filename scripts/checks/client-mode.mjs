// Phase G: advice-phrasing post-check and practice-area guess. Pure, no network.
import { checkAdvice } from "../../src/lib/ai/advice-check.ts";
import { guessPracticeArea } from "../../src/lib/ai/practice-area-guess.ts";

let failed = 0;
const check = (name, pass, extra = "") => { if (!pass) failed++; console.log(`${pass ? "PASS" : "FAIL"} ${name}${pass ? "" : `  ${extra}`}`); };
const banned = /\byou should\b|\bI (?:would )?(?:strongly )?(?:advise|recommend)\b|\byour best option\b|\bmy advice is\b/i;

const answers = [
  "You should write to your landlord and keep a copy [1].",
  "If the notice is short, you should not move out yet [2].",
  "I advise you to keep every rent receipt [1].",
  "I would recommend that you speak to a lawyer.",
  "Your best option is to negotiate a payment plan [3].",
  "My advice is to wait for a court order [1].",
  "The law requires six months' notice for a yearly tenant [1]. You should check the date on yours.",
  "You should definitely keep the receipts.",
  "A landlord cannot evict without a court order [2]. I strongly recommend you get help.",
  "The Law generally limits rent in advance to one year [1].",
];
for (const a of answers) {
  const { text, hits } = checkAdvice(a);
  check(`no advice phrasing: ${a.slice(0, 50)}`, !banned.test(text), text);
  if (!banned.test(a)) check("clean text untouched", text === a && hits.length === 0, text);
}
check("markers preserved", checkAdvice("You should keep receipts [1][2].").text.includes("[1][2]"));
check("sentence case kept", checkAdvice("You should keep it.").text.startsWith("It is generally"));

const areas = [
  ["My landlord gave me a quit notice", "tenancy"],
  ["Can my employer refuse to pay my salary?", "employment"],
  ["Who inherits if there is no will?", "wills-probate"],
  ["How do I get Governor's consent for a land sale?", "land-property"],
  ["The police arrested my brother, how does bail work?", "criminal"],
  ["How do I file for divorce?", "family"],
  ["Someone owes me money from a loan", "debt-recovery"],
  ["What's the weather like?", null],
];
for (const [q, want] of areas) check(`area: ${q}`, guessPracticeArea(q) === want, `got ${guessPracticeArea(q)}`);
console.log(failed === 0 ? "\nALL PASS" : `\n${failed} FAILED`);
process.exit(failed ? 1 : 0);
