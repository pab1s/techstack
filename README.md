<div align="center">
  <a name="readme-top"></a>

  <img src="./docs/images/icon.svg" width="88" height="88" alt="TechStack logo" />

  # TechStack

  **The engineering reading room.**

  The best writing from the teams, labs, and independent engineers building the internet, in one calm, searchable, followable place. Real Hacker News discussion decides what is popular. No fabricated metrics, no pay-to-rank.

  <br />

  [![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=nextdotjs)](https://nextjs.org)
  [![React](https://img.shields.io/badge/React-19-61dafb?style=flat-square&logo=react&logoColor=black)](https://react.dev)
  [![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
  [![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-06b6d4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
  [![SQLite](https://img.shields.io/badge/SQLite-better--sqlite3-003b57?style=flat-square&logo=sqlite&logoColor=white)](https://github.com/WiseLibs/better-sqlite3)
  <br />
  [![GitHub stars](https://img.shields.io/github/stars/pab1s/techstack?style=flat-square&logo=github)](https://github.com/pab1s/techstack/stargazers)
  [![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen?style=flat-square)](https://github.com/pab1s/techstack/pulls)

  <br />

  [Quick start](#-quick-start) · [Features](#-features) · [Screenshots](#-screenshots) · [How it works](#-how-it-works) · [Catalog](#-catalog-and-curation) · [Contributing](#-contributing)

</div>

<br />

<div align="center">
  <img src="./docs/images/demo.gif" width="960" alt="TechStack home feed scrolling in dark mode" />
  <br />
  <sub>The home feed: editor's pick, latest posts with real preview images, topic filters, and the most-discussed rail.</sub>
</div>

<details>
  <summary><kbd>Table of contents</kbd></summary>

#### TOC

- [🚀 Quick start](#-quick-start)
- [✨ Features](#-features)
- [🖼️ Screenshots](#-screenshots)
- [⚙️ How it works](#-how-it-works)
- [📚 Catalog and curation](#-catalog-and-curation)
- [⌨️ Scripts](#️-scripts)
- [🧪 Testing](#-testing)
- [🏗️ Project structure](#️-project-structure)
- [🤝 Contributing](#-contributing)
- [⚖️ Editorial and legal notes](#️-editorial-and-legal-notes)
- [🚀 Production notes](#-production-notes)

</details>

<br />

## 🚀 Quick start

Requires **Node.js 22+**. The repository bundles a real SQLite database and a JSON snapshot (about 38,000 indexed posts from 66 sources), so the app runs immediately with no API keys and no external service.

```bash
git clone https://github.com/pab1s/techstack.git
cd techstack
npm install
npm run dev        # http://localhost:3000
```

Optional: rebuild the database deterministically from the bundled snapshot (no network requests):

```bash
npm run db:reset
```

### Demo account

| Field    | Value              |
| -------- | ------------------ |
| Email    | `demo@techstack.dev` |
| Password | `demo1234`         |

The sign-in page also has a one-click demo button. The demo account ships with followed publications and saved posts so **Following** and **Favorites** are populated out of the box.

<div align="right">

[![][back-to-top]](#readme-top)

</div>

## ✨ Features

| | |
| :--- | :--- |
| **🗞️ One reading room for 66 sources** | Company engineering blogs (Meta, Netflix, Google, Stripe, Cloudflare...), research labs (Distill, Sakana AI, Mistral, Hugging Face, BAIR, Anthropic's Transformer Circuits), and 25 independent writers worth following, from Karpathy and Lilian Weng to Astral Codex Ten and Gwern. |
| **🏆 Popular that means something** | Ranked by real Hacker News discussion: `points + 2 × comments`, with Today / Week / Month / Year / All-time windows. Every score links to its HN thread. |
| **🎯 For You, Following, Favorites** | A transparent interest mix (follows and saved-topic affinity, blended with recency and discussion, no opaque model), plus synced follows and a private reading list per account. |
| **🏷️ Topics with a Research lane** | 10 topics including `Research` for papers, preprints, benchmarks, and proofs. Posts carry 1 to 3 topics, assigned by transparent keyword scoring with publication defaults. |
| **🖼️ Real preview images** | Cards show each publisher's own preview image (enriched from article `og:image` when a feed carries none). Diagrams render whole on white; photos fill their boxes. |
| **📬 Archive depth** | Feeds only show recent posts, so a resumable backfill enumerates full archives via sitemaps, HN enumeration, and paginated listings. The bundled corpus reaches back years per source. |
| **🌓 Dark and light, alike** | Semantic design tokens for both themes with a persisted toggle, system-preference default, and no flash of the wrong theme on load. |
| **📱 Responsive by container, not just viewport** | Breakpoints drive the chrome (icon rail, fixed right rail), container queries drive the cards, so layouts adapt to the column a component actually lives in. |
| **🔎 Search that finds things** | Titles, excerpts, authors, publications, companies, and topics. Keyboard shortcut `⌘K` / `Ctrl+K` / `/`. |
| **🧭 Briefs, not copies** | Every post opens a brief page with publisher context, topics, HN discussion, related reading, and a prominent link to the original article. Full article bodies are never stored or rehosted. |

<div align="right">

[![][back-to-top]](#readme-top)

</div>

## 🖼️ Screenshots

<br />

<div align="center">
  <img src="./docs/images/home-dark.png" width="960" alt="TechStack home feed in dark mode" />
  <br /><sub>Home feed, dark: editor's pick hero, topic filters, latest posts, most-discussed rail.</sub>
</div>

<br />

<div align="center">
  <img src="./docs/images/home-light.png" width="960" alt="TechStack home feed in light mode" />
  <br /><sub>Home feed, light: same layout, paper-first palette.</sub>
</div>

<br />

<div align="center">
  <img src="./docs/images/publication.png" width="960" alt="Meta Engineering publication page" />
  <br /><sub>Publication page: masthead, latest brief, archive list, and source card.</sub>
</div>

<br />

<div align="center">
  <img src="./docs/images/post.png" width="960" alt="Post brief page for OpenAI's Navier-Stokes article" />
  <br /><sub>Brief page: save, HN discussion, topics, real preview image, and links to the original.</sub>
</div>

<div align="right">

[![][back-to-top]](#readme-top)

</div>

## ⚙️ How it works

```mermaid
flowchart LR
    subgraph Sources["Publisher sources (66)"]
        RSS["RSS / Atom feeds"]
        HTML["HTML listings & adapters"]
        SM["Sitemaps & paginated listings"]
    end
    subgraph Ingest["Ingestion (scripts + src/lib/ingest)"]
        VAL["Parse & validate<br/>title, date, excerpt, image"]
        TOP["Topic assignment<br/>keywords + defaults"]
        HN["HN enrichment via Algolia<br/>48h cache per post"]
    end
    RSS --> VAL
    HTML --> VAL
    SM --> VAL
    VAL --> TOP
    TOP --> HN
    HN --> DB[("SQLite<br/>data/techstack.db")]
    HN --> SN[("Snapshot<br/>data/posts-snapshot.json")]
    DB --> UI["Next.js UI<br/>feeds, briefs, directory, search"]
    SN -. "db:reset rebuilds" .-> DB
```

Key properties of the pipeline:

- **Primary sources only.** Every catalog entry is owned by its publisher or author. No aggregators, no scraped copies.
- **Validation before storage.** Candidates must resolve to a real article (not a listing, tag page, attachment page, or redirect), with a title, a real publish date, and an excerpt. Publisher preview images are hotlinked, never copied.
- **Incremental HN refresh.** Stored HN data is seeded back into fresh candidates; Algolia is only queried for new posts, posts never checked, or posts whose `hn_checked_at` is older than 48 hours. A routine run over a 38k corpus checks a few hundred threads, not tens of thousands.
- **Merge, never replace.** The daily ingest merges its fresh window into the existing snapshot archive, so `db:reset` can never shrink the corpus. Backfills are resumable one-off jobs checkpointed per publication to both DB and snapshot.
- **Honest failure modes.** Some edges throttle or block automated fetches (HTTP 429/403). The fetcher honors `Retry-After` with exponential backoff and falls back to curl for TLS-fingerprint blocks; sources that still fail are skipped for that run and their existing data is kept. A few archives are partial where publishers removed old paths (for example, pre-2020 Google Cloud posts now return 404, and Pinterest's old engineering host redirects to careers pages).

### Ranking

For each post, TechStack stores its best matching Hacker News story:

```text
score = hn_points + 2 × hn_comments
```

**Popular** ranks posts in the selected window by this score and only includes posts with real HN discussion. **For You** (signed-in home) blends followed publications and saved-topic affinity with recency and discussion, capping two posts per publication in the primary pass. Both are deterministic and inspectable in `src/lib/queries.ts`; there is no opaque recommendation model.

<div align="right">

[![][back-to-top]](#readme-top)

</div>

## 📚 Catalog and curation

The catalog lives in [`src/lib/catalog.ts`](src/lib/catalog.ts): topic, company, and publication seeds. A **company** can own several publications; independent writers sit under the `independent` umbrella company; labs and journals get their own company rows. Every publication seed carries a `kind`: `company`, `person`, `lab`, or `journal`.

Curation bar, in short:

- Primary source owned by the person or organization.
- Demonstrable influence: widely cited posts, canonical explainers, or research that changed practice.
- Machine-readable updates (feed or sitemap) with dated entries.
- English, technical, and maintained or historically canonical (finished archives like Distill qualify).

The full expansion plan, including the phased rollout of people, labs, and the Research category, is in [`docs/curated-expansion-plan.md`](docs/curated-expansion-plan.md).

**Adding a source:** add company (if needed) and publication seeds, add an HN rule in `HISTORICAL_RULES` (`src/lib/ingest/hn.ts`) with the domain queries and allowed prefixes, then run `npm run ingest` and `npm run backfill:archive -- --pub=<slug>`.

<div align="right">

[![][back-to-top]](#readme-top)

</div>

## ⌨️ Scripts

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start the Next.js dev server on http://localhost:3000 |
| `npm run build` | Production build |
| `npm start` | Start the production server |
| `npm run ingest` | Refresh live feeds, HN discussion, DB, and snapshot (incremental) |
| `npm run backfill:archive` | Enumerate full archives into DB + snapshot. Flags: `--pub=<slug>`, `--census`, `--limit-per-pub=<n>` |
| `npm run backfill:images` | Fetch `og:image` for indexed posts that have no preview image yet |
| `npm run db:reset` | Rebuild `data/techstack.db` from catalog + snapshot (offline, deterministic) |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |
| `npm run test:e2e` | Playwright end-to-end tests |

Environment: `TECHSTACK_DB_PATH` overrides the SQLite path (handy for tests against a copy).

<div align="right">

[![][back-to-top]](#readme-top)

</div>

## 🧪 Testing

```bash
npm run typecheck
npm run lint
npm run build
npm run test:e2e
```

Playwright starts the dev server automatically unless `PLAYWRIGHT_BASE_URL` is set (an already-running server on port 3000 is reused). The suite covers guest browsing, feed ordering and filters, search, publication and topic navigation, post briefs, sign-up, following, favorites, persistence, and mobile layout.

On minimal Linux environments, Chromium may need system libraries such as `libglib-2.0-0` and `libnss3` (`npx playwright install --with-deps chromium`). The app itself has no browser dependency.

<div align="right">

[![][back-to-top]](#readme-top)

</div>

## 🏗️ Project structure

```text
src/
  app/                    routes (home, feeds, publications, companies, topics, posts, search, auth, APIs)
  components/
    feed/                 feed page, topic chips, filters, hero, right rail, sign-in gate
    explore/              publication directory and related cards
    layout/               app shell, icon rail, mobile drawer and nav
    ui/                   buttons, publication marks, topic icons, cover art, post images
  lib/
    catalog.ts            curated topic/company/publication catalog and source URLs
    schema.ts, db.ts      SQLite schema, connection, and file-replacement reopen logic
    queries.ts            typed read queries for feeds, search, publications, topics, posts
    auth.ts, password.ts  sessions and scrypt password hashing
    ingest/               feed parsing, HTML adapters, HN matching, sitemap enumeration, topics
scripts/                  ingest, archive backfill, image backfill, seed, and one-off repair CLIs
data/                     bundled SQLite database + JSON snapshot (the offline corpus)
docs/images/              README screenshots and demo gif
tests/                    Playwright end-to-end tests
```

### Data model

| Table | Purpose |
| :--- | :--- |
| `companies` | Parent organizations (Meta, Google, Anthropic, Independent...) |
| `publications` | One publisher-owned blog or feed per row, with `kind` = company, person, lab, or journal |
| `topics`, `post_topics` | Subject taxonomy (including `research`) and per-post assignments |
| `posts` | Metadata, excerpt, canonical URL, image URL, reading estimate, best HN thread, `hn_checked_at` |
| `users`, `sessions` | Accounts and hashed session tokens |
| `follows`, `favorites` | Per-user publication following and saved posts |
| `ingest_runs` | Ingestion diagnostics |

Only metadata, short excerpts, word counts, and links are stored. Full article bodies are never persisted or displayed.

<div align="right">

[![][back-to-top]](#readme-top)

</div>

## 🤝 Contributing

Contributions are welcome: new sources, bug fixes, UI polish, and tests.

1. Fork the repo and create a branch.
2. Run `npm install`, then `npm run dev`.
3. Make your change, keeping the existing patterns (`src/lib/queries.ts` for reads, `src/lib/ingest/` for sources).
4. Verify with `npm run typecheck`, `npm run lint`, and `npm run test:e2e`.
5. Open a pull request with a clear description. Commit messages follow [Conventional Commits](https://www.conventionalcommits.org).

Adding a publication? Follow the curation bar in [Catalog and curation](#-catalog-and-curation): primary sources only, with a working feed or sitemap.

<div align="right">

[![][back-to-top]](#readme-top)

</div>

## ⚖️ Editorial and legal notes

- TechStack is independent and not affiliated with the publishers, Hacker News, or Y Combinator.
- Article titles, excerpts, images, and trademarks belong to their respective owners. TechStack shows the short feed-provided excerpt, hotlinks publisher images without copying them, and always links to the canonical article.
- If a publisher asks to be removed or corrected, remove the source from `src/lib/catalog.ts`, delete its rows, and re-seed.
- RSS availability does not imply permission to republish full articles in a subscription product (see *MidlevelU, Inc. v. ACI Information Group*, 989 F.3d 1205 (11th Cir. 2021)). That is why TechStack does not host article bodies.

<div align="right">

[![][back-to-top]](#readme-top)

</div>

## 🚀 Production notes

This build is a self-contained SQLite application meant to run as a single Node process (or a VM with a persistent disk at `TECHSTACK_DB_PATH`). For a multi-region public deployment, move the same schema and query layer to Postgres and run the ingestion worker as a scheduled job; the UI and API contracts stay the same.

<br />

<div align="center">
  <sub>TechStack, the engineering reading room. <a href="#readme-top">Back to top</a></sub>
</div>

[back-to-top]: https://img.shields.io/badge/-BACK_TO_TOP-151515?style=flat-square
