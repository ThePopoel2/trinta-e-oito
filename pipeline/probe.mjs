// Probe: does Wikidata return usable squads (player + position + membership dates) for a club?
// Run: node pipeline/probe.mjs

const ENDPOINT = "https://query.wikidata.org/sparql";
const UA = "TrintaEOito/0.1 (open-data football pipeline; educational)";

async function sparql(query) {
  const url = `${ENDPOINT}?format=json&query=${encodeURIComponent(query)}`;
  const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/sparql-results+json" } });
  if (!res.ok) throw new Error(`SPARQL ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return (await res.json()).results.bindings;
}

// All P54 (member of sports team) memberships pointing at a club, with start/end + the player's
// position (P413) and nationality (P27). Club resolved by exact English label.
function squadQuery(clubLabel) {
  return `
SELECT ?player ?playerLabel ?posLabel ?natLabel ?start ?end WHERE {
  ?club rdfs:label "${clubLabel}"@en .
  ?club wdt:P31 wd:Q476028 .            # instance of: association football club
  ?player p:P54 ?st .
  ?st ps:P54 ?club .
  OPTIONAL { ?st pq:P580 ?start. }
  OPTIONAL { ?st pq:P582 ?end. }
  OPTIONAL { ?player wdt:P413 ?pos. }
  OPTIONAL { ?player wdt:P27 ?nat. }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
ORDER BY ?start`;
}

function seasonWindow(startYear) {
  return [`${startYear}-07-01`, `${startYear + 1}-06-30`];
}

// Require an explicit start date: undated memberships are useless for season-slicing.
function inSeason(start, end, win) {
  if (!start) return false;
  const s = start.slice(0, 10);
  const e = end ? end.slice(0, 10) : "9999-12-31";
  return s <= win[1] && e >= win[0];
}

async function main() {
  const club = process.argv[2] || "Leicester City F.C.";
  const year = Number(process.argv[3] || 2015);
  console.log(`Probing ${club}, season ${year}-${year + 1}\n`);

  const rows = await sparql(squadQuery(club));
  console.log(`Total membership rows returned: ${rows.length}`);

  const byPlayer = new Map();
  for (const r of rows) {
    const id = r.player.value;
    if (!byPlayer.has(id)) {
      byPlayer.set(id, {
        name: r.playerLabel?.value,
        pos: new Set(),
        nat: r.natLabel?.value,
        start: r.start?.value,
        end: r.end?.value,
      });
    }
    if (r.posLabel?.value) byPlayer.get(id).pos.add(r.posLabel.value);
  }

  const win = seasonWindow(year);
  const squad = [...byPlayer.values()].filter((p) => inSeason(p.start, p.end, win));

  const dated = [...byPlayer.values()].filter((p) => p.start).length;
  console.log(`Distinct players (all-time): ${byPlayer.size}`);
  console.log(`Of those with a START date: ${dated} (${Math.round((dated / byPlayer.size) * 100)}%)`);
  console.log(`In ${year}-${year + 1} window (dated only): ${squad.length}\n`);

  const withPos = squad.filter((p) => p.pos.size > 0).length;
  console.log(`Of those, have a position: ${withPos}/${squad.length}\n`);

  for (const p of squad.slice(0, 30)) {
    console.log(`  ${p.name} | ${[...p.pos].join("/") || "??"} | ${p.nat || "?"} | ${p.start?.slice(0, 10) || "?"}..${p.end?.slice(0, 10) || "now"}`);
  }
}

main().catch((e) => {
  console.error("FAILED:", e.message);
  process.exit(1);
});
