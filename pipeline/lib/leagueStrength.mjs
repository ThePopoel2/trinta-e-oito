/** Relative league strength as a small OVR offset, grounded in UEFA league /
 *  association coefficient rankings (Wikipedia, CC BY-SA), bucketed by era.
 *  Reflects e.g. Serie A's 1990s dominance vs the Premier League / La Liga
 *  peaks of the 2010s. J1 has no UEFA coefficient and gets a fixed discount.
 *  These offsets are calibration knobs tuned against the reference set. */
const TABLE = {
  "Premier League": [[1990, -1], [2000, 0], [2009, 1], [2016, 1]],
  "La Liga":        [[1990, 0], [2000, 1], [2010, 1], [2019, 0]],
  "Serie A":        [[1990, 1], [2000, 1], [2008, 0], [2016, 0]],
  "Bundesliga":     [[1990, 0], [2000, 0], [2010, 0]],
  "Ligue 1":        [[1990, -1], [2010, -1]],
  "J1 League":      [[1993, -4]],
};

export function leagueStrengthAdj(league, year) {
  const rows = TABLE[league];
  if (!rows) return 0;
  let adj = rows[0][1];
  for (const [from, v] of rows) if (year >= from) adj = v;
  return adj;
}
