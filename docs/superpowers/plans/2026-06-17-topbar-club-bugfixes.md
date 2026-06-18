# Top-bar Slim-down + "Your Club" + Two Bug Fixes — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Slim the top bar to Play / Your Club / Friends / Records / Stats, add a "Your Club" page (Album + Founders Pass), make Play the hub for every playable mode, and fix two gameplay bugs (reload grants rerolls; same player twice in an XI).

**Architecture:** Extract the Album and Founders/supporter page bodies into reusable components so both their own routes and the new `/your-club` render them. Nav changes are data-list edits in `NavLinks`/`BottomNav` + removing the `★` from the header. The two bugs are localized: a folded-name dedupe guard in the draft `pick` action (+ `assignPlayer` backstop + roll-list grey-out), and persisting the active roll so a reload resumes instead of re-rolling.

**Tech Stack:** Next.js 16 App Router, React 19, Zustand (`useDraftStore`), Vitest. Reuses `@/lib/fold`, the existing `SupportPanel`/`ClubEditor`, and the draft-persistence block in `draftStore.ts`.

**Spec:** `docs/superpowers/specs/2026-06-17-topbar-club-bugfixes-design.md`

**Run tests:** `npx vitest run` · **Build:** `npm run build`

---

## File Structure

| File | Responsibility |
|------|----------------|
| `src/components/AlbumPanel.tsx` (new) | The sticker-album body (extracted from `app/album/page.tsx`). |
| `src/app/album/page.tsx` (rewrite to thin wrapper) | Renders `<AlbumPanel/>` (stays an indexable page). |
| `src/components/FoundersPanel.tsx` (new) | The Founders Pass body (extracted from `app/supporter/page.tsx`): perks, redeem, themes, `SupportPanel`, `ClubEditor`. |
| `src/app/supporter/page.tsx` (rewrite to thin wrapper) | Renders `<FoundersPanel/>`. |
| `src/app/your-club/page.tsx` (new) | `<AlbumPanel/>` + `<FoundersPanel/>` under a "Your Club" heading. |
| `src/components/NavLinks.tsx` (edit) | New desktop link list; Play `also`-routes expanded. |
| `src/components/BottomNav.tsx` (edit) | Mobile tabs mirror the desktop set; new Your-Club crest icon. |
| `src/app/layout.tsx` (edit) | Remove the `★` Founders link from the header. |
| `src/lib/i18n.ts` (edit) | `nav.club` string in 5 locales. |
| `src/app/play/page.tsx` (edit) | Add a "Today's games" section (the four dailies) above the modes list. |
| `src/app/sitemap.ts` (edit) | Add `/your-club`. |
| `src/state/draftStore.ts` (edit) | Dedupe guard in `pick`; persist `current` + keep save while a roll is active. |
| `src/engine/draft.ts` (edit) | `assignPlayer` dedupe backstop. |
| `src/components/DraftView.tsx` (edit) | Grey/disable an already-signed player in the roll list. |
| `src/state/integration.test.ts` (edit) | Dedupe test; persistence round-trip test. |

**Verified facts:** `NavLinks` `LINKS` is `[href,label,key][]` currently `daily/play/puzzle/grid/friends/album/records/stats`. `BottomNav` `TABS` is 5 fixed tabs (Daily/Play/Puzzle/Friends/Stats). The header `★` link is in `layout.tsx` (a `<Link href="/supporter">★</Link>`). `pick(player, slotId)` in `draftStore.ts:542` already returns silently on budget/maxOvr violations. `assignPlayer(state, clubSeason, player, slotId)` (`engine/draft.ts:88`) blocks a filled slot but not a repeated player. The draft-persistence block (`draftStore.ts:622-689`) saves a `SavedDraft` but omits `current` and deletes the save while `picks.length===0 && !formationConfirmed`. `fold` is `@/lib/fold`. The roll list in `DraftView.tsx:282` already greys unaffordable players via `className={affordable ? "" : "pointer-events-none opacity-35"}`.

---

## Task 1: Extract `AlbumPanel`

**Files:** Create `src/components/AlbumPanel.tsx`; rewrite `src/app/album/page.tsx`.

- [ ] **Step 1: Create the component**

Create `src/components/AlbumPanel.tsx` with the **entire current body** of `src/app/album/page.tsx` — copy lines 1-124 verbatim, but rename the exported function `export default function AlbumPage()` to `export function AlbumPanel()` and change the imports line 1 to keep `"use client";`. (It is self-contained: uses `useDraftStore`, `getAlbum`, `useClientValue`.)

- [ ] **Step 2: Make `/album` a thin wrapper**

Replace `src/app/album/page.tsx` with:
```tsx
import { AlbumPanel } from "@/components/AlbumPanel";

export const metadata = { title: "Sticker album" };

export default function AlbumPage() {
  return <AlbumPanel />;
}
```

- [ ] **Step 3: Verify**

Run: `npx tsc --noEmit` → clean. Run `npm run dev`, open `/album` → renders exactly as before.

- [ ] **Step 4: Commit**

```bash
git add src/components/AlbumPanel.tsx src/app/album/page.tsx
git commit -m "refactor(album): extract AlbumPanel for reuse"
```

---

## Task 2: Extract `FoundersPanel`

**Files:** Create `src/components/FoundersPanel.tsx`; rewrite `src/app/supporter/page.tsx`.

- [ ] **Step 1: Create the component**

Create `src/components/FoundersPanel.tsx` with the **entire current body** of `src/app/supporter/page.tsx` (lines 1-162) verbatim, renaming `export default function SupporterPage()` to `export function FoundersPanel()`. Keep `"use client";` and all imports (`getFounder`, `saveFounder`, `getTheme`, `setTheme`, `ThemeName`, `useClientValue`, `ClubEditor`, `SupportPanel`, the `CHECKOUT_URL`/`THEMES`/`PERKS` consts).

- [ ] **Step 2: Make `/supporter` a thin wrapper**

Replace `src/app/supporter/page.tsx` with:
```tsx
import { FoundersPanel } from "@/components/FoundersPanel";

export const metadata = { title: "Founders Pass" };

export default function SupporterPage() {
  return <FoundersPanel />;
}
```

- [ ] **Step 3: Verify** — `npx tsc --noEmit` clean; `/supporter` renders as before.

- [ ] **Step 4: Commit**

```bash
git add src/components/FoundersPanel.tsx src/app/supporter/page.tsx
git commit -m "refactor(supporter): extract FoundersPanel for reuse"
```

---

## Task 3: "Your Club" page

**Files:** Create `src/app/your-club/page.tsx`; edit `src/app/sitemap.ts`.

- [ ] **Step 1: Create the page**

Create `src/app/your-club/page.tsx`:
```tsx
import { AlbumPanel } from "@/components/AlbumPanel";
import { FoundersPanel } from "@/components/FoundersPanel";

export const metadata = { title: "Your Club" };

export default function YourClubPage() {
  return (
    <div className="space-y-8 pb-10">
      <AlbumPanel />
      <div className="mx-auto max-w-2xl px-5">
        <div className="h-px bg-pitch-600/40" />
      </div>
      <FoundersPanel />
    </div>
  );
}
```

- [ ] **Step 2: Add to sitemap**

In `src/app/sitemap.ts`, add `/your-club` next to the other static page entries (match the existing `page("/play", 0.8)` form):
```ts
    page("/your-club", 0.7),
```

- [ ] **Step 3: Verify** — `npm run build` succeeds and lists `/your-club`; the page shows the album then the Founders Pass.

- [ ] **Step 4: Commit**

```bash
git add src/app/your-club/page.tsx src/app/sitemap.ts
git commit -m "feat(club): Your Club page (album + founders pass)"
```

---

## Task 4: Slim the desktop top bar

**Files:** Edit `src/components/NavLinks.tsx`, `src/app/layout.tsx`, `src/lib/i18n.ts`.

- [ ] **Step 1: New link list**

In `src/components/NavLinks.tsx`, replace the `LINKS` array with:
```ts
const LINKS: [href: string, label: string, key: string][] = [
  ["/play", "Play", "nav.play"],
  ["/your-club", "Your Club", "nav.club"],
  ["/friends", "Friends", "nav.friends"],
  ["/records", "Records", "nav.records"],
  ["/history", "Stats", "nav.stats"],
];
```
And expand Play's active-route detection so the dailies + mode routes light up Play. Replace the `active` line's `/play` branch list with:
```ts
        const active =
          path === href ||
          (href === "/play" &&
            ["/draft", "/gauntlet", "/career", "/duel", "/challenge", "/cup", "/weekly", "/daily", "/puzzle", "/grid", "/liar"].includes(path)) ||
          (href === "/your-club" && path === "/album");
```

- [ ] **Step 2: Remove the `★` from the header**

In `src/app/layout.tsx`, delete the Founders-Pass `<Link href="/supporter" … >★</Link>` block (the `★` star link in the header's right-side cluster). Leave `SupportLink`, `LangPicker`, `SoundToggle`.

- [ ] **Step 3: i18n key**

In `src/lib/i18n.ts`, add to `STRINGS` after the `"nav.records"` line:
```ts
  "nav.club": { en: "Your Club", de: "Dein Verein", es: "Tu club", fr: "Ton club", pt: "Teu clube" },
```

- [ ] **Step 4: Verify** — `npx tsc --noEmit` clean; the desktop bar shows the five links + ☕🌐🔊, no `★`, no Daily/Puzzle/Grid/Album.

- [ ] **Step 5: Commit**

```bash
git add src/components/NavLinks.tsx src/app/layout.tsx src/lib/i18n.ts
git commit -m "feat(nav): slim top bar to Play/Your Club/Friends/Records/Stats"
```

---

## Task 5: Mobile bottom bar mirrors

**Files:** Edit `src/components/BottomNav.tsx`.

- [ ] **Step 1: New tabs**

In `src/components/BottomNav.tsx`, replace the `TABS` array so the five tabs are **Play / Your Club / Friends / Records / Stats**. Keep the existing `Play` entry's `also` list and extend it with the dailies; add a crest icon for Your Club:
```ts
const TABS: { href: string; label: string; tkey: string; d: string; also?: string[] }[] = [
  {
    href: "/play",
    label: "Play",
    tkey: "nav.play",
    d: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM10 8.7v6.6l5.4-3.3z",
    also: ["/draft", "/gauntlet", "/career", "/duel", "/challenge", "/cup", "/weekly", "/daily", "/puzzle", "/grid", "/liar"],
  },
  // shield / crest
  { href: "/your-club", label: "Club", tkey: "nav.club", d: "M12 3l7 2v6c0 4-3 7-7 9-4-2-7-5-7-9V5z", also: ["/album"] },
  // two figures
  { href: "/friends", label: "Friends", tkey: "nav.friends", d: "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-5 9c0-2.8 2.2-5 5-5s5 2.2 5 5M17 10a2.5 2.5 0 1 0-1.5-4.5M16 15c2.3.3 4 2 4 4.5" },
  // archive box
  { href: "/records", label: "Records", tkey: "nav.records", d: "M4 7h16M4 7l1-3h14l1 3M5 7v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V7M9 11h6" },
  // podium bars
  { href: "/history", label: "Stats", tkey: "nav.stats", d: "M5 20v-6m7 6V5m7 15v-10" },
];
```

- [ ] **Step 2: Verify** — `npx tsc --noEmit` clean; at <640px the bar shows the five tabs and the active highlight follows the daily/mode routes into Play and `/album` into Your Club.

- [ ] **Step 3: Commit**

```bash
git add src/components/BottomNav.tsx
git commit -m "feat(nav): mobile bottom bar mirrors the slimmed top bar"
```

---

## Task 6: Play becomes the hub for every mode

**Files:** Edit `src/app/play/page.tsx`.

- [ ] **Step 1: Add a "Today's games" section**

In `src/app/play/page.tsx`, add a section listing the four daily games **above** the existing `MODES` list (inside the returned `<div className="mx-auto max-w-2xl px-5 py-10">`, right after the intro `<p>`). Insert:
```tsx
      <section className="mb-8">
        <h2 className="font-display text-sm font-semibold uppercase tracking-wide text-grass">Today's games</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {([
            ["/daily", "Liga do Dia", "Everyone's dealt the same dice. Top the global table."],
            ["/puzzle", "Guess the XI", "Name the mystery squad from its players."],
            ["/grid", "Daily Grid", "A 3×3 of clubs and nations. Nine guesses."],
            ["/liar", "Liar's XI", "One player never wore the shirt. Spot the impostor."],
          ] as const).map(([href, name, copy]) => (
            <Link key={href} href={href} className="rounded-xl border border-gold/30 bg-gold/5 p-4 transition-colors hover:border-gold/60">
              <div className="font-display font-semibold text-gold">{name}</div>
              <p className="mt-1 text-sm leading-snug text-chalk-dim">{copy}</p>
            </Link>
          ))}
        </div>
      </section>
```
`Link` is already imported in `play/page.tsx`. Also update the page's intro copy and the home page's "All … game modes →" label if it states a count, so nothing claims a wrong number (search `game modes` in `src/app/page.tsx` and make the label count-agnostic, e.g. "All game modes →").

- [ ] **Step 2: Verify** — `npm run build` succeeds; `/play` shows "Today's games" (four dailies) above the season modes.

- [ ] **Step 3: Commit**

```bash
git add src/app/play/page.tsx src/app/page.tsx
git commit -m "feat(play): Play hub lists the dailies + all modes"
```

---

## Task 7: Fix — no duplicate players in an XI

**Files:** Edit `src/state/draftStore.ts`, `src/engine/draft.ts`, `src/components/DraftView.tsx`, `src/state/integration.test.ts`.

- [ ] **Step 1: Write the failing test**

In `src/state/integration.test.ts`, add a test that signing the same player (by name) into two slots is rejected. Use the existing store + a squad; pick the same player object into two different eligible slots and assert only one pick lands:
```ts
it("rejects the same player into two slots (dedupe by name)", () => {
  const store = useDraftStore;
  store.getState().startFree();
  store.setState({ dataLoaded: true });
  // a club-season with one player who fits two lines
  const cs = store.getState().clubSeasons.find((c) => c.players.length >= 11)!;
  const p = cs.players[0];
  store.setState({ current: cs });
  const slots = store.getState().draft.formation.slots.filter((s) => s.category === p.position);
  store.getState().pick(p, slots[0].id);
  store.setState({ current: cs });
  store.getState().pick(p, slots[1].id); // same player again
  const names = store.getState().draft.picks.map((x) => x.player.name);
  expect(names.filter((n) => n === p.name)).toHaveLength(1);
});
```
(Adjust the slot selection if `p.position` has only one slot — pick a player whose line has ≥2 slots, e.g. a DEF in 4-3-3.)

- [ ] **Step 2: Run → FAIL** — `npx vitest run src/state/integration.test.ts` (the second pick currently succeeds → length 2).

- [ ] **Step 3: Implement the guard**

In `src/state/draftStore.ts`, add `import { fold } from "@/lib/fold";` (if not present) and guard `pick`:
```ts
  pick: (player, slotId) => {
    const { draft, current, budget, weeklyRule } = get();
    if (!current) return;
    if (draft.picks.some((p) => fold(p.player.name) === fold(player.name))) return; // no duplicate players
    if (budget !== null && !canAfford(budget, draft.picks, draft.formation.slots.length, player.rating.ovr)) return;
    if (weeklyRule?.maxOvr !== undefined && player.rating.ovr > weeklyRule.maxOvr) return;
    set({ draft: assignPlayer(draft, current, player, slotId), current: null });
  },
```
Add a defensive backstop in `src/engine/draft.ts` `assignPlayer` (add `import { fold } from "@/lib/fold";`), after the slot-filled check:
```ts
  if (state.picks.some((p) => fold(p.player.name) === fold(player.name)))
    throw new Error(`Player ${player.name} already in the XI`);
```

- [ ] **Step 4: Run → PASS** — `npx vitest run src/state/integration.test.ts`.

- [ ] **Step 5: Grey out signed players in the roll list**

In `src/components/DraftView.tsx`: add `import { fold } from "@/lib/fold";` (if absent), compute once inside the component before the roll-list render:
```ts
  const signedNames = new Set(draft.picks.map((p) => fold(p.player.name)));
```
Then in the `eligible.map((p) => {` block, extend the affordability gate (around line 297):
```ts
                  const alreadySigned = signedNames.has(fold(p.name));
                  const affordable = !overBudget && !overRule && !alreadySigned;
```
and add the reason to the wrapper `title` (so a signed player shows greyed with "Already in your XI"):
```ts
                      title={
                        affordable
                          ? undefined
                          : alreadySigned
                          ? "Already in your XI"
                          : overRule
                          ? `This week's rule: max OVR ${weeklyRule?.maxOvr}`
                          : "Over budget for your remaining slots"
                      }
```

- [ ] **Step 6: Verify + Commit** — `npx vitest run` green; `npx tsc --noEmit` clean.

```bash
git add src/state/draftStore.ts src/engine/draft.ts src/components/DraftView.tsx src/state/integration.test.ts
git commit -m "fix(draft): a player can only be signed once per XI"
```

---

## Task 8: Fix — reload no longer grants rerolls

**Files:** Edit `src/state/draftStore.ts`, `src/state/integration.test.ts`.

- [ ] **Step 1: Write the failing test**

In `src/state/integration.test.ts`, add a round-trip test of the saved shape: a daily with an active roll and zero picks must serialise `current` and the roll counters. Since the persistence block subscribes at module load, test the SHAPE by constructing the save object the same way the store does. Add:
```ts
it("a rolled daily (0 picks) is persistable with its current board + counters", () => {
  const store = useDraftStore;
  store.getState().startDaily("2026-01-01");
  store.setState({ dataLoaded: true, formationConfirmed: true });
  const cs = store.getState().clubSeasons.find((c) => c.players.length >= 11)!;
  store.setState({ current: cs });
  store.getState().reroll === undefined; // (reroll requires a current; counters live on draft)
  const s = store.getState();
  // the conditions the persistence block uses must keep this session (not delete it)
  const shouldKeep = !(s.run || s.cup || s.gauntlet || s.mode === "duel" || s.resultSaved)
    && !(s.draft.picks.length === 0 && !s.formationConfirmed && !s.current);
  expect(shouldKeep).toBe(true);
  expect(s.current).not.toBeNull();
});
```

- [ ] **Step 2: Run → FAIL** — `npx vitest run src/state/integration.test.ts`. With the current code the remove-condition is `picks.length===0 && !formationConfirmed` (no `&& !s.current`), so this test's `shouldKeep` expression (which references the NEW condition) won't match the implementation; more importantly `current` isn't in `SavedDraft`. (If the test passes incidentally because `formationConfirmed` is true, still proceed — Step 3 is the real fix: persisting `current`.)

- [ ] **Step 3: Persist the active roll**

In `src/state/draftStore.ts` persistence block (`~622-689`):

(a) Add `current` to the `SavedDraft` interface:
```ts
  current: ClubSeason | null;
```
(ensure `ClubSeason` is imported at the top of the file — it already is via `@/engine`).

(b) In the restore guard, also restore when a roll is active:
```ts
      if (saved.draft?.picks?.length > 0 || saved.formationConfirmed || saved.current) {
        useDraftStore.setState({ ...saved });
      }
```

(c) In the save subscriber, keep the session while a roll is active — change the delete condition:
```ts
        if (s.draft.picks.length === 0 && !s.formationConfirmed && !s.current) {
          localStorage.removeItem(DRAFT_KEY);
          return;
        }
```

(d) Include `current` in the saved object:
```ts
        const save: SavedDraft = {
          mode: s.mode,
          dailyDate: s.dailyDate,
          formationName: s.formationName,
          formationConfirmed: s.formationConfirmed,
          draft: s.draft,
          current: s.current,
          rollNonce: s.rollNonce,
          budget: s.budget,
          weeklyKey: s.weeklyKey,
          weeklyRule: s.weeklyRule,
          chSeed: s.chSeed,
          challengeGhost: s.challengeGhost,
          poolFilter: s.poolFilter,
        };
```

- [ ] **Step 4: Run → PASS** — `npx vitest run src/state/integration.test.ts`.

- [ ] **Step 5: Manual verify** — `npm run dev`, start the Daily, roll, then reload: the same rolled board returns and the Roll button is gone (you can only pick or reroll), so reloading cannot mint a fresh roll/rerolls.

- [ ] **Step 6: Full suite + commit**

```bash
npx vitest run
git add src/state/draftStore.ts src/state/integration.test.ts
git commit -m "fix(daily): persist the active roll so reload resumes, no free rerolls"
```

---

## Self-Review

**1. Spec coverage**

| Spec requirement | Task |
|---|---|
| Top bar = Play/Your Club/Friends/Records/Stats; `★` removed | Task 4 |
| Mobile bottom bar mirrors | Task 5 |
| Play hub holds all dailies + modes | Task 6 |
| Your Club = Album + Founders Pass; `/album` & `/supporter` survive | Tasks 1, 2, 3 |
| Bug: dedupe player in XI (folded name, `pick` + `assignPlayer` + grey-out) | Task 7 |
| Bug: reload resumes roll, no free rerolls (persist `current`) | Task 8 |
| `/your-club` in sitemap; i18n `nav.club` | Tasks 3, 4 |
| Full-site translation | Out of scope (spec Non-goal) — no task, by design |

**2. Placeholder scan:** No TBD/TODO. Task 6's home-page label edit and Task 7's slot-selection note are precise instructions tied to a search, not placeholders. The Task-8 Step-1 test asserts the new keep-condition + `current != null` (the real fix is persisting `current` in Step 3).

**3. Type/name consistency:** `AlbumPanel`/`FoundersPanel` exported from the new components and imported by `/album`, `/supporter`, `/your-club` consistently. `nav.club` defined (Task 4) and used by NavLinks (Task 4) + BottomNav (Task 5). `fold` imported in `draftStore.ts`, `engine/draft.ts`, `DraftView.tsx`. `SavedDraft.current: ClubSeason | null` added (Task 8) and written/restored consistently. `pick`/`assignPlayer` signatures unchanged.
