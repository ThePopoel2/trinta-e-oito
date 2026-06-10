// Map a Wikidata position label (often archaic) to a GK/DEF/MID/FWD bucket.
function bucketOf(label) {
  const l = label.toLowerCase();
  if (l.includes("goalkeeper") || l === "keeper") return "GK";
  // forwards / wingers / strikers
  if (
    l.includes("forward") ||
    l.includes("striker") ||
    l.includes("winger") ||
    l.includes("centre-forward") ||
    l.includes("center-forward")
  )
    return "FWD";
  // defenders (incl. backs, sweeper, centre-half)
  if (
    l.includes("back") ||
    l.includes("defender") ||
    l.includes("sweeper") ||
    l.includes("centre-half") ||
    l.includes("center-half")
  )
    return "DEF";
  // midfield (incl. archaic "wing half", "half")
  if (l.includes("midfield") || l.includes("half") || l.includes("playmaker")) return "MID";
  return null;
}

/** Pick a primary bucket from a set of position labels. GK wins; else mode; default MID. */
export function primaryPosition(labels) {
  const tally = { GK: 0, DEF: 0, MID: 0, FWD: 0 };
  let any = false;
  for (const lab of labels) {
    const b = bucketOf(lab);
    if (b) {
      tally[b]++;
      any = true;
    }
  }
  if (tally.GK > 0) return "GK";
  if (!any) return "MID";
  return ["FWD", "DEF", "MID"].sort((a, b) => tally[b] - tally[a])[0];
}

// Short role codes in display order, with the line(s) each can occupy.
const ROLE_DEFS = [
  ["GK", /goalkeeper|keeper/, ["GK"]],
  ["CB", /centre-back|center-back|central defender|sweeper|libero/, ["DEF"]],
  ["LB", /left-back|left back/, ["DEF"]],
  ["RB", /right-back|right back/, ["DEF"]],
  ["WB", /wing-back|wingback/, ["DEF", "MID"]],
  ["FB", /full-back|fullback/, ["DEF"]],
  ["CDM", /defensive midfield/, ["MID"]],
  ["CAM", /attacking midfield|playmaker/, ["MID"]],
  ["CM", /midfielder|wing half|centre half(?!.*back)|half-back|inside left|inside right/, ["MID"]],
  ["LW", /left wing/, ["FWD", "MID"]],
  ["RW", /right wing/, ["FWD", "MID"]],
  ["W", /winger|wide midfield|outside (left|right|forward)/, ["FWD", "MID"]],
  ["ST", /striker|centre-forward|center-forward|second striker|inside forward|forward/, ["FWD"]],
];

/**
 * Full position profile from a player's career P413 labels:
 * buckets = every line he can occupy (primary first), role = display codes ("ST/RW").
 */
export function rolesOf(labels) {
  const primary = primaryPosition([...labels]);
  const codes = [];
  const buckets = new Set([primary]);
  for (const [code, re, lines] of ROLE_DEFS) {
    for (const lab of labels) {
      if (re.test(lab.toLowerCase())) {
        if (!codes.includes(code)) codes.push(code);
        for (const l of lines) buckets.add(l);
        break;
      }
    }
  }
  // GK never doubles as outfield (and vice versa) — keeps drafts sane
  const ordered = [primary, ...[...buckets].filter((b) => b !== primary)];
  const final = primary === "GK" ? ["GK"] : ordered.filter((b) => b !== "GK");
  return { buckets: final, role: codes.slice(0, 3).join("/") || primary };
}
