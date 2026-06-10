// Coverage audit: league-season completeness + star appearance counts.
// Run after ingest: node pipeline/audit.mjs
import { readFileSync } from "node:fs";
import { STAR_PEAKS } from "./lib/stars.mjs";

const d = JSON.parse(readFileSync("public/clubs.json", "utf8"));

// 1) league-season counts that look short
const LEAGUES = ["Premier League", "La Liga", "Serie A", "Bundesliga", "Ligue 1"];
const EXPECT_MIN = 16;
console.log("== league-seasons with suspiciously few clubs ==");
for (const L of LEAGUES) {
  const counts = {};
  for (const c of d.filter((c) => c.league === L)) counts[c.seasonLabel] = (counts[c.seasonLabel] || 0) + 1;
  for (const [s, n] of Object.entries(counts).sort()) if (n < EXPECT_MIN) console.log(`  ${L} ${s}: ${n}`);
}

// 2) star coverage: anchored players with very few appearances are suspects
console.log("\n== star anchors appearing in <= 4 club-seasons ==");
const counts = new Map();
for (const c of d) for (const p of c.players) if (STAR_PEAKS[p.name] !== undefined) counts.set(p.name, (counts.get(p.name) || 0) + 1);
const rows = Object.keys(STAR_PEAKS)
  .map((n) => [n, counts.get(n) || 0])
  .sort((a, b) => a[1] - b[1]);
for (const [n, c] of rows) if (c <= 4) console.log(`  ${String(c).padStart(2)}  ${n}`);
console.log(`\n(stars total: ${rows.length}, median appearances: ${rows[Math.floor(rows.length / 2)][1]})`);
