# DESIGN.md — 38-0

## Theme
Dark. Scene: a football obsessive on their phone, late at night, dim room, chasing 38-0 — the mood is floodlit stadium at night + the hush of a record book. Dark is the physical truth here, not a tool-aesthetic default.

## Color (OKLCH — neutrals tinted toward pitch green, never pure #000/#fff)
Strategy: **Committed** — a deep pitch-green surface carries the product; emerald is the live/action signal; gold is earned prestige; red is loss (always icon/label-paired).

```
--pitch-900: oklch(0.15 0.018 162);  /* base background */
--pitch-800: oklch(0.19 0.021 162);  /* raised surface */
--pitch-700: oklch(0.24 0.024 163);  /* card / panel */
--pitch-600: oklch(0.31 0.022 164);  /* border / hairline */
--chalk:     oklch(0.96 0.008 150);  /* primary text (off-white, green-tinted) */
--chalk-dim: oklch(0.74 0.020 155);  /* muted text */
--emerald:   oklch(0.74 0.17 162);   /* primary action, WIN */
--emerald-d: oklch(0.56 0.14 162);   /* pressed / deep */
--gold:      oklch(0.83 0.135 88);   /* prestige: CHAMPION/INVINCIBLE/PERFECT */
--amber:     oklch(0.80 0.13 80);    /* DRAW */
--rust:      oklch(0.63 0.20 25);    /* LOSS / alert (icon+label paired) */
```

## Typography
Three tiers, strict roles:
- Poster: **Anton** (`font-poster`) — the scoreboard/headline voice. ONLY: masthead wordmark, home hero "38–0", live-match scoreline, tier reveals (PERFECT / OUT / scalps / duel verdicts). Uppercase, tracking-wide, leading ≤1. Never UI labels, buttons, or table data.
- Display + data numerals: **Space Grotesk** (700/500, `font-display`) — table figures, stats, chips, section headings. Tabular numerals (`tnum`) for anything that aligns in columns.
- Body / UI: **Inter** (400/500/600).
- Hierarchy by scale + weight; ratio ≥1.25 between steps. Numbers are the largest things on most screens.

## Elevation & layout
- Flat, hairline-bordered panels over the pitch-900 base; elevation via subtle lightness steps (pitch-800/700), not heavy shadow. One faint top sheen on hero surfaces, never glassmorphism.
- The draft uses a real vertical **pitch board** (slots positioned in formation shape), not stacked rows. No identical card grids. No side-stripe borders. No gradient text.
- Rhythm: vary spacing; tight clusters for data, generous air around hero numbers.

## Navigation
- Phones (<640px): fixed **bottom tab bar** (Daily / Play / Puzzle / Friends / Stats), 24px stroke icons + 10px labels, active = grass with a top indicator bar, safe-area-inset padded. The native football-app pattern (FotMob/Sofascore class).
- ≥640px: top masthead nav. Masthead lockup is the poster-voice "38–0" plus a tracking-wide microline.
- The home front page leads with a **featured fixture card** for the Daily (gold-framed, kickoff CTA), not generic buttons.

## Motion
- Ease-out-expo / quart only. No bounce. Reveal scorelines and tracker cells with quick opacity+transform; never animate layout props.
- The signature motion is the **matchday reveal** (one game at a time) and the **tier reveal** on the result card.

## Components
Pitch board · formation selector (pill segmented) · roll panel (club + league/era badges) · player chip (NAME + OVR, position dot, no photo) · ATT/DEF + chemistry meters · matchday ticker (live W/D/L) · 38-cell tracker · live league table (tabular) · PERFECT-alive status banner · prestige result card.

## Accessibility
WCAG AA contrast. Never color-only: W/D/L carry letters + shape, alerts carry icon + label. Respect prefers-reduced-motion. Full keyboard nav.
