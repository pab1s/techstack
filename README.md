# TechStack

**The engineering reading room.** TechStack brings the writing published by the teams building the internet — Uber, Netflix, Meta, DoorDash, Airbnb, Google, Spotify, Stripe, Cloudflare and more — into one calm, searchable, followable place.

It is a **Substack-style reader for company engineering blogs**, built on the same principle as HackerTube: TechStack is a discovery layer, not a content host. Every post credits its publisher and links to the original article. No full articles are copied or rehosted.

## Features

- **Editorial home feed** with an editor's pick, the latest writing, and a popular ranking.
- **Multiple ways to read:** For You, Latest, Popular, Following and Favorites.
- **Transparent Popular ranking:** ordered by real Hacker News discussion (`points + 2 × comments`) with Today / Week / Month / Year / All-time windows. No fabricated view counts, no pay-to-rank.
- **Filter by topic, publication and time window** with shareable URLs.
- **Publication directory and company pages** for 30+ publisher-owned sources, including multiple Google publications as separate titles.
- **Brief pages** with publisher metadata, topics, Hacker News discussion context, related reading, and a prominent link to the full story on the original site.
- **Accounts** with email/password or one-click demo sign-in, synced Following and Favorites, and a private saved list.
- **Full-text search** across titles, excerpts, authors, publication names and topics.
- **Responsive, accessible interface** with desktop sidebar, mobile bottom navigation and mobile menu, keyboard search shortcut (`⌘K` / `Ctrl+K` / `/`), and light editorial styling.

## Quick start

Requires Node.js 22+.

```bash
npm install
npm run db:reset      # rebuild data/techstack.db from the bundled real-data snapshot
npm run dev           # http://localhost:3000
```

The repository includes `data/techstack.db` and `data/posts-snapshot.json`, so the app works immediately. `npm run db:reset` recreates the database deterministically from the snapshot without making any network requests.

### Demo account

- **Email:** `demo@techstack.dev`
- **Password:** `demo1234`

The sign-in page also has a **Continue with the demo account** button. Demo data includes followed publications and saved posts so Following and Favorites are populated.

## Refreshing the content

```bash
npm run ingest        # fetch live feeds + Hacker News discussion, update DB and snapshot
npm run db:reset      # rebuild DB from the refreshed snapshot (optional)
```

`npm run ingest` reads the live catalog in `src/lib/catalog.ts`:

- **Native RSS/Atom feeds** for most publications. Entries whose feed carries no image are enriched by fetching the article page's `og:image`/`twitter:image`, so preview cards show the publisher's real preview image.
- **Custom HTML adapters** for sources without working feeds (Uber Engineering, DoorDash Engineering, LinkedIn Engineering).
- **Hacker News via the public Algolia API** for real discussion metrics. Recent feed entries and historical, highly discussed posts are matched to publications; only the strongest HN thread per post is stored.

Network availability and publisher markup change, so a run may skip a source that is temporarily blocking requests. Existing data is never deleted by a partial run. HN discussion is refreshed incrementally: only new posts and posts whose `hn_checked_at` is older than 48h are re-checked against Algolia, and the snapshot merges the fresh window into the existing archive instead of replacing it. Note: as of the bundled snapshot, DoorDash's edge rejects automated requests from the build machine's IP (HTTP 403), so that one publication currently has no indexed posts; its adapter works when the publisher allows the request, and the next successful ingest will populate it.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Next.js dev server |
| `npm run build` | Production build |
| `npm start` | Start the production server |
| `npm run db:reset` | Rebuild `data/techstack.db` from catalog + snapshot |
| `npm run ingest` | Refresh real posts, HN discussion and snapshot |
| `npm run backfill:images` | Fetch `og:image` for indexed posts that have no preview image yet (snapshot + DB) |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript |
| `npm run test:e2e` | Playwright end-to-end tests (see below) |

## Architecture

- **Next.js 16 App Router + React 19 + TypeScript** — server-rendered pages and route handlers.
- **SQLite via `better-sqlite3`** — zero-ops local database at `data/techstack.db` (`TECHSTACK_DB_PATH` overrides the path). Schema and connection live in `src/lib/schema.ts` and `src/lib/db.ts`.
- **Tailwind CSS v4** — design tokens and editorial styling in `src/app/globals.css`.
- **Adaptive layout** — viewport breakpoints drive the chrome (`lg`: icon rail + fixed right sidebar and no top bar; `xl`: sidebar 420px; `3xl`: 460px; `xs`: small-phone type steps), while feed components (`PostCard`, `FeaturedPostCard`) adapt via container queries (`@container` on the feed column / lists), so cards respond to their column width rather than the viewport.
- **Custom session auth** — scrypt password hashing (`src/lib/password.ts`), opaque session tokens hashed in the `sessions` table, `httpOnly` cookies (`src/lib/auth.ts`). No third-party auth service or API keys required.
- **Ingestion worker** — TypeScript scripts under `scripts/` and `src/lib/ingest/`.
- **No ORM** — typed query helpers in `src/lib/queries.ts`; all feed/filter queries are parameterized SQL.

### Data model

| Table | Purpose |
| --- | --- |
| `companies` | Parent organizations (Uber, Google, Netflix…) |
| `publications` | One publisher-owned blog/feed per row; a company can have several |
| `topics`, `post_topics` | Subject taxonomy and post assignments (1–3 topics per post) |
| `posts` | Post metadata, excerpt, canonical URL, image URL, reading estimate and best HN thread metrics |
| `users`, `sessions` | Accounts and hashed session tokens |
| `follows`, `favorites` | Per-user publication following and saved posts |
| `ingest_runs`, `source_suggestions` | Ingestion diagnostics and reader suggestions |

Only metadata, short excerpts, word counts and links are stored. Full article bodies are never persisted or displayed.

### Ranking

For each post, TechStack stores the best matching Hacker News story:

```text
score = hn_points + 2 × hn_comments
```

The **Popular** view ranks posts published in the selected window by this score and only includes posts with real HN discussion. Cards display the underlying points and comments and link to the HN thread. Posts without a thread are still available under Latest and search but are not presented as popular.

**For You** is a transparent interest mix: followed publications and the topics of saved posts carry extra weight, blended with recency and discussion, with a cap of two posts per publication in the primary pass. It is not an opaque ML model.

## Project structure

```text
src/
  app/                    routes (home, feeds, publications, companies, topics, posts, search, about, auth, APIs)
  components/
    feed/                 feed page, tabs, filters, hero, right rail, sign-in gate
    explore/              publication directory and related cards
    post/                 post brief components
    search/               search components
    auth/                 auth forms and editorial panel
    layout/               app shell, sidebar, top bar, mobile nav
    ui/                   buttons, publication marks, topic icons, cover art, post images
  lib/
    catalog.ts            curated topic/company/publication catalog + source URLs
    schema.ts, db.ts      SQLite schema + connection
    queries.ts            typed read queries for feeds, search, publications, topics, posts
    auth.ts, password.ts  sessions and password hashing
    ingest/               feed/HTML/HN parsing helpers
scripts/                  ingestion and seed CLIs
data/                     SQLite database + bundled snapshot
tests/                    Playwright end-to-end tests
```

## Testing

```bash
npm run typecheck
npm run lint
npm run build
npm run test:e2e
```

Playwright starts the dev server automatically unless `PLAYWRIGHT_BASE_URL` is set. Tests cover guest browsing, feed ordering and filters, search, publication/topic navigation, post briefs, sign-up, following, favorites, persistence and mobile layout.

On minimal Linux environments, Chromium may need system libraries such as `libglib-2.0-0` and `libnss3` (`npx playwright install --with-deps chromium`). The app itself has no native browser dependency.

## Editorial and legal notes

- TechStack is independent and not affiliated with the publishers, Hacker News or Y Combinator.
- Article titles, excerpts, images and trademarks belong to their respective owners. TechStack shows a short feed-provided excerpt, hotlinks publisher images without copying them, and always links to the canonical article.
- If a publisher asks to be removed or corrected, remove the source from `src/lib/catalog.ts`, delete its rows, and re-seed.
- RSS availability does not imply permission to republish full articles in a subscription product (see *MidlevelU, Inc. v. ACI Information Group*, 989 F.3d 1205 (11th Cir. 2021)). That is why TechStack does not host article bodies.

## Production notes

This build is a self-contained SQLite application intended to run as a single Node process (or a VM with a persistent disk). For a multi-region public deployment, move the same schema and query layer to Postgres and run the ingestion worker as a scheduled job; the UI and API contracts stay the same.
