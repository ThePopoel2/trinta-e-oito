// Spot-check season-authenticity after a re-rate.
import { readFileSync } from "node:fs";
const d = JSON.parse(readFileSync("public/clubs.json", "utf8"));

const find = (name, club, season) => {
  for (const c of d) {
    if (!c.clubName.includes(club)) continue;
    if (season && c.seasonLabel !== season) continue;
    const p = c.players.find((p) => p.name === name);
    if (p) return `${c.clubName} ${c.seasonLabel}: ${p.rating.ovr}`;
  }
  return `${name} @ ${club} ${season ?? ""}: NOT FOUND`;
};

console.log("== fringe stints (should be LOW) ==");
console.log("Salah  ", find("Mohamed Salah", "Chelsea", "2014-15"));
console.log("KDB    ", find("Kevin De Bruyne", "Chelsea", "2013-14"));
console.log("Pirlo  ", find("Andrea Pirlo", "Internazionale", "1999-2000"));

console.log("\n== peak stints (should be HIGH, intact) ==");
console.log("Salah  ", find("Mohamed Salah", "Liverpool", "2018-19"));
console.log("Messi  ", find("Lionel Messi", "Barcelona", "2011-12"));
console.log("Müller ", find("Thomas Müller", "Bayern", "2015-16"));
console.log("Lewa   ", find("Robert Lewandowski", "Bayern", "2020-21"));

const ov = d.flatMap((c) => c.players.map((p) => p.rating.ovr));
const s = [...ov].sort((a, b) => b - a);
console.log(
  `\ndist: max ${s[0]} p99 ${s[Math.floor(ov.length * 0.01)]} p90 ${s[Math.floor(ov.length * 0.1)]} median ${s[Math.floor(ov.length * 0.5)]} avg ${(ov.reduce((a, b) => a + b) / ov.length).toFixed(1)}`
);
