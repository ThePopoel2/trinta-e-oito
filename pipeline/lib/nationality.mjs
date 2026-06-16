/** Pure helpers for the home-nations nationality fix. No I/O, no network. */

const HOME = new Set(["England", "Scotland", "Wales", "Northern Ireland"]);
const isHome = (n) => HOME.has(n) || n === "Ireland";

/** Normalise a Wikidata "country for sport" (P1532) / birthplace label to a
 *  dataset nationality string. P1532 is authoritative for football nationality,
 *  so any real country is accepted (e.g. Yaya Touré -> Ivory Coast, Jamal
 *  Musiala -> Germany); "Republic of Ireland" is folded to "Ireland" to match
 *  existing data. Returns null only for the bad bucket itself / empty values. */
export function normalizeNation(label) {
  if (!label) return null;
  if (label === "United Kingdom") return null; // never resolve back to the bad bucket
  if (label === "Republic of Ireland") return "Ireland";
  return label;
}

/** Resolve a UK-bucketed player's real nation. Prefers a home nation when the
 *  player has one (British players), otherwise takes their country-for-sport
 *  (dual-nationals who represent another country), then birthplace, then a
 *  curated override. Returns null only when nothing resolves (left as UK). */
export function chooseNation({ sport = [], birthHome = null, override = null }) {
  const norm = sport.map(normalizeNation).filter(Boolean);
  const home = norm.find(isHome);
  if (home) return home; // a genuine home nation always wins
  if (norm.length) return norm[0]; // else their real sport nation (Nigeria, Germany, ...)
  if (birthHome) {
    const n = normalizeNation(birthHome);
    if (n) return n;
  }
  if (override) return override; // trusted curated correction
  return null;
}

/** name -> nation, skipping unresolved; same-name collisions resolved by max sitelinks. */
export function buildNameMap(resolved) {
  const map = new Map();
  const best = new Map();
  for (const r of resolved) {
    if (!r.nation) continue;
    const prev = best.get(r.name);
    if (!prev || (r.sitelinks ?? 0) > (prev.sitelinks ?? 0)) {
      map.set(r.name, r.nation);
      best.set(r.name, r);
    }
  }
  return map;
}

/** Rewrite "United Kingdom" players in place using name->nation. Never drops rows. */
export function applyToClubs(clubs, nameToNation) {
  let changed = 0;
  let residual = 0;
  const perNation = {};
  for (const cs of clubs) {
    for (const p of cs.players) {
      if (p.nationality !== "United Kingdom") continue;
      const nat = nameToNation.get(p.name);
      if (nat) {
        p.nationality = nat;
        changed++;
        perNation[nat] = (perNation[nat] || 0) + 1;
      } else {
        residual++;
      }
    }
  }
  return { clubs, changed, residual, perNation };
}
