// Runs every phase's database checks in order. Usage: npm run check:db
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";

const files = readdirSync(new URL(".", import.meta.url)).filter((f) => /^phase-[a-z]\.mjs$/.test(f)).sort();
let failed = false;
for (const file of files) {
  const r = spawnSync(process.execPath, [new URL(file, import.meta.url).pathname], { stdio: "inherit" });
  if (r.status !== 0) failed = true;
  console.log("");
}
process.exitCode = failed ? 1 : 0;
