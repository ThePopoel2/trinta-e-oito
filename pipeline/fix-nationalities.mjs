// Run-once backfill: split "United Kingdom" into the real football nation.
// Reads player QIDs from the existing club caches, resolves P1532 (country for
// sport) with a P19->P131* birthplace fallback, and rewrites public/clubs.json.
// Resumable: SPARQL results are cached under pipeline/.cache/nat/.
//   NODE_OPTIONS=--dns-result-order=ipv4first node pipeline/fix-nationalities.mjs

import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { sparql, qid } from "./lib/sparql.mjs";
import { chooseNation, buildNameMap, applyToClubs } from "./lib/nationality.mjs";

const CACHE = "pipeline/.cache";
const NAT = `${CACHE}/nat`;
const CLUBS = "public/clubs.json";
const HOME_QIDS = ["Q21", "Q22", "Q25", "Q26"]; // England, Scotland, Wales, Northern Ireland

// Curated overrides for any famous unresolved names (filled after the first dry run).
const OVERRIDES = {};

const readJson = (p) => JSON.parse(readFileSync(p, "utf8"));
function cachedJson(path, compute) {
  if (existsSync(path)) return Promise.resolve(readJson(path));
  return compute().then((v) => {
    mkdirSync(NAT, { recursive: true });
    writeFileSync(path, JSON.stringify(v));
    return v;
  });
}

/** Collect distinct British players from the top-level club caches. */
function collectBritish() {
  const byQid = new Map(); // qid -> { qid, name, sitelinks }
  for (const f of readdirSync(CACHE)) {
    if (!/^Q\d+\.json$/.test(f)) continue; // skip nat/ wiki/ fd/ subdirs
    let rows;
    try { rows = readJson(`${CACHE}/${f}`); } catch { continue; }
    for (const r of rows) {
      if (r.natLabel?.value !== "United Kingdom" || !r.player?.value) continue;
      const id = qid(r.player.value);
      const sitelinks = Number(r.sitelinks?.value || 0);
      const name = r.playerLabel?.value;
      const prev = byQid.get(id);
      if (!prev || sitelinks > prev.sitelinks) byQid.set(id, { qid: id, name, sitelinks });
    }
  }
  return [...byQid.values()];
}

const chunk = (arr, n) => { const o = []; for (let i = 0; i < arr.length; i += n) o.push(arr.slice(i, i + n)); return o; };
const values = (qids) => qids.map((q) => `wd:${q}`).join(" ");

/** qid -> [sport-nation labels] via P1532. */
async function resolveSport(qids) {
  return cachedJson(`${NAT}/p1532.json`, async () => {
    const out = {};
    for (const part of chunk(qids, 100)) {
      const rows = await sparql(
        `SELECT ?p ?natLabel WHERE { VALUES ?p { ${values(part)} } ?p wdt:P1532 ?nat .
         SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }`
      );
      for (const r of rows) {
        const id = qid(r.p.value);
        (out[id] ??= []).push(r.natLabel?.value);
      }
    }
    return out;
  });
}

/** qid -> home nation via birthplace P19 -> P131* in {England,Scotland,Wales,NI}. */
async function resolveBirth(qids) {
  return cachedJson(`${NAT}/birth.json`, async () => {
    const out = {};
    for (const part of chunk(qids, 80)) {
      const rows = await sparql(
        `SELECT ?p ?homeLabel WHERE { VALUES ?p { ${values(part)} }
         ?p wdt:P19 ?bp . ?bp wdt:P131* ?home . VALUES ?home { ${values(HOME_QIDS)} }
         SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }`
      );
      for (const r of rows) out[qid(r.p.value)] ??= r.homeLabel?.value;
    }
    return out;
  });
}

async function main() {
  const brits = collectBritish();
  console.log(`British players in caches: ${brits.length}`);
  const allQids = brits.map((b) => b.qid);

  const sport = await resolveSport(allQids);
  // residual = no usable sport value yet (resolve cheaply with chooseNation sport-only)
  const residualQids = brits
    .filter((b) => !chooseNation({ sport: sport[b.qid] || [] }))
    .map((b) => b.qid);
  console.log(`Unresolved after P1532: ${residualQids.length} -> birthplace fallback`);
  const birth = residualQids.length ? await resolveBirth(residualQids) : {};

  const resolved = brits.map((b) => ({
    name: b.name,
    sitelinks: b.sitelinks,
    nation: chooseNation({
      sport: sport[b.qid] || [],
      birthHome: birth[b.qid] || null,
      override: OVERRIDES[b.name] || null,
    }),
  }));

  const nameToNation = buildNameMap(resolved);
  const clubs = readJson(CLUBS);
  const before = clubs.reduce((n, c) => n + c.players.length, 0);
  const { changed, residual, perNation } = applyToClubs(clubs, nameToNation);
  const after = clubs.reduce((n, c) => n + c.players.length, 0);

  if (after !== before) throw new Error(`row count changed ${before} -> ${after}`);
  writeFileSync(CLUBS, JSON.stringify(clubs));

  console.log(`\nRewrote ${changed} rows. Residual "United Kingdom": ${residual}.`);
  console.log("Per nation:", JSON.stringify(perNation));
  const stillUk = resolved.filter((r) => !r.nation).map((r) => r.name);
  if (stillUk.length) console.log(`Unresolved names (left as UK): ${[...new Set(stillUk)].slice(0, 40).join(", ")}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
