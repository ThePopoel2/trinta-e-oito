/** Pure helpers for the home-nations nationality fix. No I/O, no network. */

const HOME = new Set(["England", "Scotland", "Wales", "Northern Ireland"]);

/** Normalise a Wikidata P1532 / birthplace label to a dataset bucket name.
 *  Returns the home nation, "Ireland", or null when implausible for a
 *  UK-bucketed footballer (so the caller leaves the player as "United Kingdom"). */
export function normalizeNation(label) {
  if (!label) return null;
  if (label === "Republic of Ireland" || label === "Ireland") return "Ireland";
  return HOME.has(label) ? label : null;
}

/** The fallback ladder: sport nation (P1532) -> birthplace home nation -> curated override. */
export function chooseNation({ sport = [], birthHome = null, override = null }) {
  for (const l of sport) {
    const n = normalizeNation(l);
    if (n) return n;
  }
  if (birthHome) {
    const n = normalizeNation(birthHome);
    if (n) return n;
  }
  if (override) {
    const n = normalizeNation(override);
    if (n) return n;
  }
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
