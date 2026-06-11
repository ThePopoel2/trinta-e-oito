# Going live: domain + launch playbook

## 1. The domain (~10 minutes, ~10-15 €/year, only you can do this)

**Name suggestions** (check availability in the Vercel UI; short and spellable beats clever):
- `38zero.com` — short, brandable, easy to say out loud
- `play38.com` / `goperfect.gg`
- `trintaeoito.com` — on-brand, harder for non-Portuguese speakers to spell

**Steps (Vercel sells domains, DNS auto-configures):**
1. vercel.com → your project → **Settings → Domains** → type the name → **Buy**.
2. It attaches to the project automatically with SSL. Done; both the old `.vercel.app` URL and the new domain work.
3. Project → **Settings → Environment Variables** → add `NEXT_PUBLIC_SITE_URL = https://yourdomain.com` → **Redeploy**. Metadata, sitemap, OG tags and share texts all switch to the new domain by themselves.

## 2. Search (already wired in code)
- robots.txt + sitemap.xml are live; canonical URLs and JSON-LD VideoGame schema set; 6 server-rendered league pages give Google real content to index.
- After the domain is attached: **Google Search Console** (search.google.com/search-console) → add the domain → submit `https://yourdomain.com/sitemap.xml`. 5 minutes; do the same at Bing Webmaster Tools.

## 3. Distribution playbook (the order matters)

**Week 1 — friends and feedback:**
- Send 5-10 friends a **challenge link** (finish a free run → "⚔ Challenge a friend"). Challenge links are the strongest hook because they're personal.
- Post your daily-result grid in your football group chats every day for a week. The grid is the ad.

**Week 2 — communities (one per day, not all at once):**
- **Reddit:** r/WebGames ("free browser football draft game, 4,000 real historic squads"), r/incremental_games (gauntlet/album angle), r/soccer's Daily Discussion (casually, with your result grid — read each sub's self-promo rules first).
- **Hacker News:** "Show HN: I built a football draft sim on open data (4,200 real squads, original ratings)" — the open-data/legal-clean angle is genuinely HN-interesting.
- **Discord:** football servers (FM community, club servers) — share the daily, not the homepage.

**Week 3 — product surfaces:**
- **Product Hunt** launch (free, schedule a Tuesday).
- Short-form video: screen-record a PERFECT run's final matchday + tier reveal; post as a YouTube Short / TikTok with the squad listed.

**Ongoing:** the two dailies + weekly are the retention engine; share your own grids daily wherever football is discussed. Respond to every rating complaint publicly ("fixed within a day" builds the brand).

## 4. Pre-launch checklist
- [x] robots, sitemap, canonical, JSON-LD, league pages, OG card, PWA manifest
- [x] GDPR notice + non-affiliation + CC BY-SA attribution (/about)
- [ ] Domain + `NEXT_PUBLIC_SITE_URL` (you)
- [ ] Search Console + Bing submission (you, after domain)
- [ ] Supabase keys → global leaderboards (strongly recommended before big posts: competition retains visitors)
- [ ] If/when selling the Founders Pass: Impressum + withdrawal notice first (German law), Lemon Squeezy checkout URL
- [ ] A privacy-contact alias on /about (any address you control)
