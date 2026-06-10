// Recompute all ratings on the existing public/clubs.json from stored signals
// (sl = sitelinks, a = age-at-season) — no re-querying. Applies star anchors.
import { readFileSync, writeFileSync } from "node:fs";
import { ratingFor, deriveAttDef } from "./lib/rating.mjs";
import { STAR_PEAKS, starRating } from "./lib/stars.mjs";

const OUT = "public/clubs.json";
const data = JSON.parse(readFileSync(OUT, "utf8"));

let n = 0;
const matched = new Set();
for (const cs of data) {
  for (const p of cs.players) {
    if (typeof p.sl !== "number") continue;
    const peak = STAR_PEAKS[p.name];
    if (peak) matched.add(p.name);
    const ovr = peak ? starRating(peak, p.a ?? null, cs.league) : ratingFor(p.sl, cs.league, p.a ?? null);
    const { att, def } = deriveAttDef(p.position, ovr);
    p.rating = { ovr, att, def };
    n++;
  }
}

writeFileSync(OUT, JSON.stringify(data, null, 0));

const ov = data.flatMap((c) => c.players.map((p) => p.rating.ovr));
const sorted = [...ov].sort((a, b) => b - a);
console.log(`re-rated ${n} players across ${data.length} club-seasons`);
console.log(
  `dist: max ${sorted[0]} p99 ${sorted[Math.floor(ov.length * 0.01)]} p90 ${sorted[Math.floor(ov.length * 0.1)]} median ${sorted[Math.floor(ov.length * 0.5)]} avg ${(ov.reduce((a, b) => a + b) / ov.length).toFixed(1)}`
);
console.log(`anchors matched: ${matched.size}/${Object.keys(STAR_PEAKS).length}`);
const unmatched = Object.keys(STAR_PEAKS).filter((x) => !matched.has(x));
if (unmatched.length) console.log(`unmatched: ${unmatched.join(", ")}`);
