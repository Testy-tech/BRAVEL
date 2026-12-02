// Phase F: the citation check removes markers that don't map to a retrieved passage.
// Pure function, no network. Run: node scripts/checks/citations.mjs
import { checkCitations, stripCitationMarkers } from "../../src/lib/ai/citations.ts";

let failed = 0;
function check(name, actual, expected) {
  const pass = JSON.stringify(actual) === JSON.stringify(expected);
  if (!pass) failed++;
  console.log(`${pass ? "PASS" : "FAIL"} ${name}${pass ? "" : `\n  expected ${JSON.stringify(expected)}\n  got      ${JSON.stringify(actual)}`}`);
}

// A stubbed model reply citing a passage that was never sent ([9]; only 3 were sent).
const stub = "A yearly tenant is owed six months' notice [1]. The court applied this strictly [2][9]. See also the overruled authority [9].";
const r = checkCitations(stub, 3);
check("faked [9] is removed", r.text.includes("[9]"), false);
check("valid markers kept", r.used, [1, 2]);
check("removed markers reported", r.removed, [9]);
check("no dangling space before punctuation", r.text.endsWith("authority."), true);

check("groups are expanded and validated", checkCitations("Both apply [1, 3, 7].", 3).text, "Both apply [1][3].");
check("ranges are expanded", checkCitations("See [1-3].", 5).used, [1, 2, 3]);
check("zero is never valid", checkCitations("Nothing [0].", 3).used, []);
check("an answer citing nothing has no used markers", checkCitations("I could not find this in the passages.", 4).used, []);
check("only invalid markers leaves nothing used", checkCitations("Made up [12][13].", 4).used, []);
check("history markers are stripped", stripCitationMarkers("Notice is six months [1][2]."), "Notice is six months.");

console.log(failed === 0 ? "\nALL PASS" : `\n${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
