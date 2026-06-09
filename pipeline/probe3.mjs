import { sparql } from "./lib/sparql.mjs";

function pq(label) {
  return `SELECT ?club ?clubLabel WHERE { ?s rdfs:label "${label}"@en . ?s wdt:P1923 ?club . SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }`;
}

const labels = [
  "2005–06 FA Premier League",
  "2005–06 Premier League",
  "2012–13 Bundesliga",
  "2012–13 Fußball-Bundesliga",
  "2016–17 Ligue 1",
];

for (const l of labels) {
  try {
    const rows = await sparql(pq(l));
    console.log(`\n"${l}": ${rows.length} clubs`);
    if (rows.length > 0 && rows.length <= 24)
      console.log("  " + rows.map((r) => r.clubLabel.value).join(", "));
  } catch (e) {
    console.log(`\n"${l}": ERROR ${e.message}`);
  }
}
