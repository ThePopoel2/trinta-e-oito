// Probe: can we get the participating clubs of a league-season from Wikidata (P1923)?
const ENDPOINT = "https://query.wikidata.org/sparql";
const UA = "TrintaEOito/0.1 (open-data football pipeline; educational)";

async function sparql(query) {
  const url = `${ENDPOINT}?format=json&query=${encodeURIComponent(query)}`;
  const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/sparql-results+json" } });
  if (!res.ok) throw new Error(`SPARQL ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return (await res.json()).results.bindings;
}

// Participating teams (P1923) of the season item identified by exact English label.
function participantsQuery(seasonLabel) {
  return `
SELECT ?club ?clubLabel WHERE {
  ?season rdfs:label "${seasonLabel}"@en .
  ?season wdt:P1923 ?club .
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}`;
}

async function main() {
  for (const label of ["2015–16 Premier League", "1994–95 Serie A", "2010–11 La Liga"]) {
    try {
      const rows = await sparql(participantsQuery(label));
      console.log(`\n${label}: ${rows.length} clubs`);
      console.log("  " + rows.map((r) => `${r.clubLabel.value} [${r.club.value.split("/").pop()}]`).join("\n  "));
    } catch (e) {
      console.log(`\n${label}: ERROR ${e.message}`);
    }
  }
}

main().catch((e) => {
  console.error("FAILED:", e.message);
  process.exit(1);
});
