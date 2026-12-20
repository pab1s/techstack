# TechStack data

This folder holds the local SQLite database and the JSON snapshot produced by the ingestion pipeline.

## Files

- `data/techstack.db` — SQLite reader database rebuilt from the catalog + snapshot.
- `data/posts-snapshot.json` — deterministic snapshot of ingested posts (`{ generatedAt, posts: SnapshotPost[] }`), sorted by publication slug, then `publishedAt` descending.

## Commands

```bash
npm run ingest    # fetch publisher feeds/HTML, enrich with HN Algolia data, update DB + snapshot
npm run db:reset  # delete data/techstack.db* and rebuild from catalog + data/posts-snapshot.json
```

`npm run db:reset` runs `scripts/seed.ts`, which removes the existing DB (`-wal`/`-shm` too), applies `SCHEMA_SQL` via `getDb()`, inserts the catalog, posts, topics, demo user, and sample follows/favorites.

## Demo account

- Email: `demo@techstack.dev`
- Password: `demo1234`
- Name: Maya Chen (`#D9582B`)

The demo user follows 7 publications (`uber-engineering`, `netflix-techblog`, `meta-engineering`, `stripe-engineering`, `airbnb-tech`, `spotify-engineering`, `cloudflare-blog`) and favorites 5 varied popular posts selected via SQL (distinct publications and primary topics).

## Ingestion notes

- Feed parsing is a dependency-free RSS 2.0 / Atom / RDF parser (`src/lib/ingest/feed.ts`) supporting CDATA, `content:encoded`, `media:content`/`enclosure`, `dc:creator`/`author`, and categories. Feeds are limited to their latest 18 valid entries.
- HTML adapters (`src/lib/ingest/adapters.ts`):
  - **Uber Engineering**: parses the embedded `__LOCAL_REDUX_STATE` article feed JSON, then fetches article metadata (`og:*`/description) for excerpts/images.
  - **DoorDash Engineering**: uses the WordPress REST API (`/wp-json/wp/v2/posts?_embed=1`) since the site's RSS endpoints are empty/comment feeds; falls back to feed probes and HTML index + article metadata. Cloudflare rejects Node's TLS fingerprint with 403, so `fetchText` falls back to `curl` with browser headers on 403.
  - **LinkedIn Engineering**: parses the server-rendered card list and fetches article pages for excerpt, lead paragraph, word count, and image.
- Dates: entries without a valid date are skipped. A few feeds (e.g. Google Developers) omit dates on every entry; for those only, the pipeline probes the article page for a real `article:published_time`/JSON-LD date instead of fabricating one.
- Historical HN discovery: for each publication domain, Algolia story search (`numericFilters=points>40`, `hitsPerPage=30`) finds high-engagement URLs not already in the feed. Article pages are fetched for real metadata; it is capped at 10 per publication and 250 overall. Medium-hosted sites (`netflixtechblog.com`, `medium.com/...`) block automated article fetches with Cloudflare 403, so their historical additions are skipped while their native feeds still populate the publication.
- HN enrichment: exact-URL Algolia search picks the best matching thread per post after verifying normalized URL equality (including known host aliases). Only real thread data is stored: `hnPoints = points`, `hnComments = num_comments`, `score = points + 2 * comments`. Posts without a matching thread keep zeros/null HN fields.
- Topics: deterministic keyword classifier (`src/lib/ingest/topics.ts`) weighted 3.5× for title, 1× for excerpt, 2.2× for categories, with publication defaults filled in so each post has 1–3 valid topics.
- URLs: canonical URLs normalize scheme (`https`), host (lowercase, no `www.`, default ports removed), drop fragments/tracking parameters (`utm_*`, `fbclid`, `gclid`, `ref`, `source`, etc.), remove all query params on Medium-family hosts, and strip trailing slashes. `url_hash = sha1(canonicalUrl)`. Post slugs are `title-slug-<first 8 hex of url_hash>`.
