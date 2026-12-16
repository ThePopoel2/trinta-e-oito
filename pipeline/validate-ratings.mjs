import { readFileSync } from "node:fs";
import { join } from "node:path";
import { REFERENCE } from "./lib/reference-set.mjs";

const fold = (s) => (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const data = JSON.parse(readFileSync(join(process.cwd(), "public", "clubs.json"), "utf8"));
const index = new Map();
for (const cs of data) {
  for (const p of cs.players) index.set(`${fold(p.name)}|${cs.seasonLabel}`, p.rating.ovr);
}

let pass = 0, fail = 0, missing = 0;
for (const r of REFERENCE) {
  const ovr = index.get(`${fold(r.name)}|${r.season}`);
  if (ovr == null) { missing++; console.log(`  ?  ${r.name} ${r.season}: NOT FOUND`); continue; }
  const ok = ovr >= r.lo && ovr <= r.hi;
  if (ok) pass++; else fail++;
  console.log(`  ${ok ? "OK " : "XX "} ${r.name} ${r.season}: ${ovr} (want ${r.lo}-${r.hi})`);
}

const all = data.flatMap((cs) => cs.players.map((p) => p.rating.ovr)).sort((a, b) => a - b);
const pct = (p) => all[Math.floor((p / 100) * all.length)];
console.log(`\nReference: ${pass} pass / ${fail} fail / ${missing} missing of ${REFERENCE.length}`);
console.log(`Distribution: median ${pct(50)}, p90 ${pct(90)}, p99 ${pct(99)}, max ${all[all.length - 1]}`);
console.log(`%>=85: ${(100 * all.filter((x) => x >= 85).length / all.length).toFixed(1)}  %<=60: ${(100 * all.filter((x) => x <= 60).length / all.length).toFixed(1)}`);

process.exit(fail > REFERENCE.length * 0.2 ? 1 : 0);
