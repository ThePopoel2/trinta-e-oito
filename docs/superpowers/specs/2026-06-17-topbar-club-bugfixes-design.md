# Top-bar slim-down + "Your Club" + two bug fixes — design

**Date:** 2026-06-17
**Status:** approved design, pre-implementation
**Scope:** Consolidate the top navigation, add a "Your Club" page (Album + Founders Pass), and fix two gameplay bugs (reload-grants-rerolls, duplicate player in an XI). Full-site translation is explicitly **out of scope** (separate follow-up — see Non-goals).

## Problems

1. **Top bar is overloaded** — 8 links (Daily, Play, Puzzle, Grid, Friends, Album, Records, Stats) plus 4 right-side icons (☕ Support, 🌐 Language, 🔊 Sound, ★ Founders Pass). Too many choices.
2. **No "Your Club" home** — the sticker Album and the Founders Pass/supporter content live in two disconnected places (the `Album` link and the `★` icon).
3. **Bug — reload grants fresh rerolls (daily):** the in-progress draft is only persisted once `picks.length > 0` (`draftStore.ts:666`), and the active roll (`current`) and roll counters reset on reload. So in a daily, before your first pick you can refresh to reset `rollsUsed`/`rerollsRemaining` and re-roll for a better board — defeating the one-attempt daily.
4. **Bug — same player twice in an XI:** `assignPlayer` (`engine/draft.ts:88`) only blocks an already-filled *slot*; it never checks whether the *player* is already signed. Because the same real player appears in multiple club-season rolls (different `id`s, same name), they can be signed into two slots.

## Design

### A. Top bar (`NavLinks.tsx`) + mobile bottom bar (`BottomNav.tsx`)

New primary links: **Play · Your Club · Friends · Records · Stats**. Utility icons (right): ☕ Support · 🌐 Language · 🔊 Sound. The `★` Founders Pass icon is **removed** from the header (its content moves into Your Club).

- Drop the separate `Daily`, `Puzzle`, `Grid` links — they live inside **Play** now (which already exists as the modes hub; the `also` active-route list in NavLinks expands to include `/daily`, `/puzzle`, `/grid`, `/liar`).
- Replace the `Album` link with **Your Club** (`/your-club`).
- **Mobile `BottomNav`** (5 fixed tabs) mirrors this: **Play · Your Club · Friends · Records · Stats** (replacing Daily/Play/Puzzle/Friends/Stats), keeping the existing icon vocabulary. (`/your-club` gets a new crest/shield icon.)

### B. Play hub (`src/app/play/page.tsx`)

`/play` becomes the single home for **every playable mode**:
- **Today's games** (featured at top): Daily (Liga do Dia), Guess the XI, Daily Grid, Liar's XI — each a card linking to its route.
- **Game modes** (the existing list): Free play, Gauntlet, Continental Cup, The Weekly, Career, Duel.
The home page's existing "All game modes →" link continues to point at `/play`; its label/count is updated to match. The standalone `/daily`, `/puzzle`, `/grid`, `/liar` routes are unchanged (still directly linkable and cross-linked) — Play just becomes their hub.

### C. "Your Club" page (`src/app/your-club/page.tsx`, new)

A single page combining the two existing surfaces, top to bottom:
1. **Album** — extract the sticker-album body from `src/app/album` into a shared component (`AlbumPanel`), so both `/your-club` and `/album` render it. `/album` stays as a thin wrapper around `AlbumPanel` (NOT a redirect — it remains its own indexable page).
2. **Founders Pass / Support** — the supporter content (currently `/supporter` + the `★`): the pass pitch, theme unlocks, and the redeem/support actions, via the existing `SupportPanel`/supporter components.
Title "Your Club". Added to `sitemap.ts`. `/supporter` and `/album` routes remain (linked from Your Club) so nothing breaks.

### D. Fix — reload no longer grants rerolls

Persist the in-progress draft from the **first roll**, not the first pick, and include the active roll:
- Add `current` and the roll counters to the saved shape (`SavedDraft`), and change the save-trigger so a session with `rollsUsed > 0` (or `current != null`) is saved even at `picks.length === 0`.
- On restore, `current`, `rollNonce`, `rollsUsed`, and `rerollsRemaining` come back, so a reload resumes the exact board and cannot mint fresh rerolls. (Mid-season/cup/gauntlet/duel/finished sessions are still not persisted, as today.)

### E. Fix — no duplicate players in an XI

In the `pick` action (`draftStore.ts:542`), reject (silently `return`, matching the existing budget/maxOvr guards) when the player is already in the XI, comparing by **diacritic-folded name** (`@/lib/fold`) since the same player from different club-seasons has different `id`s. Mirror the guard in `assignPlayer` (throw) as a defensive backstop. The draft UI greys/disables an already-signed player in the roll list so the rule is visible, not just enforced.

## Components & data flow

Nav (NavLinks/BottomNav) → routes. Play hub composes links to the daily routes + mode routes. Your Club composes the Album component + Support components. The two bug fixes are localized to `draftStore.ts` (persistence + pick guard) and `engine/draft.ts` (assignPlayer backstop); `fold` already exists.

## Testing

- **Unit:** `assignPlayer`/pick dedup — signing a player already in the XI is rejected and the XI is unchanged (engine test). Draft-persistence round-trip — a daily with `rollsUsed>0, picks=0` saves and restores `current`/counters (store-level test).
- **Manual:** reload a daily mid-roll → same board, no extra rerolls; try to sign the same player twice → blocked + greyed; top bar shows the 5 links; Play lists all dailies + modes; Your Club shows album + founders content; mobile bottom bar mirrors.

## Non-goals

- **Full-site translation** — translating all game screens (9 modes + dailies) across the 5 locales is a large, separate effort; its own spec/plan later. This batch does NOT expand i18n coverage. (A middle-ground "translate the main game flow only" can be scoped then.)
- No rating/engine/data changes.
- No removal of the `/daily`, `/puzzle`, `/grid`, `/liar`, `/album`, `/supporter` routes (kept for direct links + SEO; just de-emphasised in the bar).
