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
