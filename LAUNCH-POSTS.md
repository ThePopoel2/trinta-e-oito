# Ready-to-paste launch posts

Each post is final copy. Paste, adjust one word if you like, send. One per day beats all at once.

---

## Reddit · r/WebGames
**Title:** 38-0 — draft an XI from 4,000 real historic football squads, then chase a perfect 38-win season

**Body:**
Free browser game, no ads, no signup. A dice lands on a real club-season (every big-5 club 1990–2026 plus the J-League), you sign one player, repeat until you have an XI, then manage it through a full simulated season. 38 wins and 0 draws is "PERFECT" and it's brutally rare. There's a Wordle-style daily where everyone gets the same dice, plus a guess-the-squad puzzle.

https://38nil.app

Built on open data (Wikidata), ratings are computed not copied, and the sim is a Dixon-Coles model if anyone wants to nerd out about it.

---

## Hacker News · Show HN
**Title:** Show HN: A football draft sim built entirely on open data (4,200 real squads)

**Body:**
I wanted a football game that owns nothing: no licensed photos, no crests, just names and facts. So it's built from Wikidata club-season memberships (P54 with date qualifiers), player positions from P413, and per-stint appearances/goals from P1350/P1351. Ratings are an original model: a fame proxy (sitelink counts) × league × age-at-season curve × stint performance, with hand-set anchors for ~150 legends.

The match engine is Dixon-Coles double-Poisson with the low-score correction, seeded per-day so the daily challenge is provably fair: the seed is public and every season can be replayed from it (there's a "verify fairness" button that re-runs all 38 rounds client-side).

It's free, no accounts: https://38nil.app

Happy to answer anything about the Wikidata modeling traps (club-season items pointing at squadless entities was a fun one).

---

## Reddit · r/soccer (Daily Discussion comment, casual)
Been playing this free browser thing where you draft an XI from random real historic squads (dice landed me 2004 Chelsea and I took prime Makélélé) and then sim a 38-game season trying to go unbeaten. The daily one gives everyone identical dice so it's actually competitive: 38nil.app — anyone beaten CHAMPION on today's?

---

## Product Hunt
**Tagline:** Draft football legends. Chase the perfect season.
**First comment:** 38-0 is a free, no-signup browser game: a dice assigns you a real historic club-season (4,200 squads, 1990–2026, six leagues), you draft one player per roll into a real formation, then manage your XI through a simulated 38-game season. One draw kills perfection. Daily shared-dice challenge, friends leagues, sticker album, cup and gauntlet modes. Built on open data; no photos, no licenses, just football history and probability.

---

## Discord / group chats (short)
made my all-time XI out of random historic squads and went 36-1-1, one bloody draw against 2013 Bayern. daily challenge gives everyone the same dice: https://38nil.app/daily — beat my score

---

## Twitter/X · launch thread starter
Built a free football game from pure open data: 4,200 real historic squads, dice-draft an XI, sim a 38-game season, chase 38-0. No ads, no signup, runs in the browser. The daily gives everyone the same dice. 38nil.app
