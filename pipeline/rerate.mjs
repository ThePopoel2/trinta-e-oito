// Recompute ratings on the existing generated.json from stored sitelinks (`sl`) — no re-querying.
import { readFileSync, writeFileSync } from "node:fs";
import { ratingFromSitelinks, deriveAttDef } from "./lib/rating.mjs";

const OUT = "src/data/generated.json";
const data = JSON.parse(readFileSync(OUT, "utf8"));

let n = 0;
for (const cs of data) {
  for (const p of cs.players) {
    if (typeof p.sl !== "number") continue;
    const ovr = ratingFromSitelinks(p.sl, cs.league);
    const { att, def } = deriveAttDef(p.position, ovr);
    p.rating = { ovr, att, def };
    n++;
  }
}

writeFileSync(OUT, JSON.stringify(data, null, 0));

const ov = data.flatMap((c) => c.players.map((p) => p.rating.ovr));
const avg = (ov.reduce((a, b) => a + b, 0) / ov.length).toFixed(1);
console.log(`re-rated ${n} players across ${data.length} club-seasons`);
console.log(`ovr min/max/avg: ${Math.min(...ov)} / ${Math.max(...ov)} / ${avg}`);

// show a mid-table vs elite contrast if present
for (const name of ["Watford", "Barcelona", "Sunderland", "Real Madrid"]) {
  const cs = data.find((c) => c.clubName === name);
  if (cs) {
    const top = [...cs.players].sort((a, b) => b.rating.ovr - a.rating.ovr).slice(0, 4);
    console.log(`  ${name} ${cs.seasonLabel}: ${top.map((p) => `${p.name} ${p.rating.ovr}`).join(", ")}`);
  }
}
