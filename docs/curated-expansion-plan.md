# Expansion plan: influential people, labs, and a Research category

Goal: add influential *people* who publish influential technical writing, and
research labs/journals, without lowering the catalog bar (primary,
publisher-owned sources only — the same rule the launch catalog uses).

## Taxonomy changes (prerequisite)

1. **New topic `research`** ("Research"): papers, preprints, benchmarks,
   ablations, theory, replication. Keyword seed must not swallow `ai-ml`:
   favour `arxiv, preprint, paper, benchmark, ablation, empirical, study,
   replication, reproducibility, theoretical, proof, neurips, icml, iclr,
   acl, emnlp, journal, proceedings`. Existing research-heavy publications
   (Google Research, DeepMind, OpenAI) will gain this topic via keywords;
   new lab/person sources carry it in `defaultTopics`.
2. **`PublicationSeed.kind`** (new optional field): `"company" | "person" |
   "lab" | "journal"`. Drives nothing functional yet except directory
   grouping/labels; defaults to `"company"` for all current seeds.
3. **People need a company parent.** Personal blogs are independent of the
   author's employer, so add one umbrella company:
   `independent` ("Independent", website placeholder) and point every
   person blog at it. Their company page becomes "people worth following".
   Labs get their own company rows (Sakana AI, Liquid AI, Baseten,
   Anthropic, Mistral, Cohere, Hugging Face, Together AI, UC Berkeley,
   Distill).

## Curation criteria

- Primary source owned by the person/lab (no aggregators, no Medium
  mirrors of someone else's writing; a person's own Substack/domain counts).
- Demonstrable influence: widely cited posts, canonical explainers, or
  research that changed practice — not just follower counts.
- Machine-readable updates: RSS/Atom feed, or a sitemap (for the planned
  sitemap-watch source type), with dated entries.
- English, technical, still maintained *or* historically canonical
  (a finished archive like Distill is acceptable if backfilled).

## Tier 1 — people (feed verified 2026-12-20)

| Person | Blog | Feed | Why |
|---|---|---|---|
| Andrej Karpathy | karpathy.github.io | `/feed.xml` ✅ | Canonical DL education posts ("Neural Networks: Zero to Hero" companion essays) |
| Jay Alammar | jalammar.github.io | `/feed.xml` ✅ | The Illustrated Transformer / GPT visual guides |
| Lilian Weng | lilianweng.github.io | `/index.xml` ✅ | OpenAI-era LLM/agent surveys everyone cites |
| Chip Huyen | huyenchip.com | `/feed.xml` ✅ | ML systems in production, *Designing Machine Learning Systems* author |
| Eugene Yan | eugeneyan.com | `/rss/` (known; unreachable from build env — re-verify at ingest) | Applied ML/infra essays, Amazon/Uber/Adyen |
| Sebastian Raschka | sebastianraschka.com (Substack "Ahead of AI") | `magazine.sebastianraschka.com/feed` ✅ | LLM research roundups, ML book author |
| Simon Willison | simonwillison.net | `/atom/everything/` (known; re-verify) | Developer-tooling/LLM field notes, extremely influential |
| Dan Luu | danluu.com | `/atom.xml` (known; re-verify) | Performance/systems deep dives |
| Julia Evans | jvns.ca | `/atom.xml` ✅ | Systems/tooling explainers, widely taught |
| Eli Bendersky | eli.thegreenplace.net | `/feeds/all.atom.xml` ✅ | Compilers, CPython and C++ internals |
| Gary Marcus | garymarcus.substack.com | `/feed` ✅ | AI critique; the counterweight voice |
| Nathan Lambert | interconnects.ai | `/feed` ✅ | Post-training/RLHF landscape, ex-HF |
| Bilal Chughtai | thesequence.substack.com | `/feed` ✅ | Research-paper roundups ("The Sequence") |
| Arvind Narayanan | aisnakeoil.substack.com | `/feed` ✅ | AI Snake Oil; policy + practice |
| Ethan Mollick | oneusefulthing.org | `/feed` ✅ | Applied generative AI in organizations |

| Sam Altman | blog.samaltman.com | `/rss.xml` ✅ | Rare but canonical essays from OpenAI's CEO |
| Russ Cox | research.swtch.com | `/feed.atom` ✅ | Go/compiler archaeology, ex-Google ("research!rsc") |
| Julia Silge | juliasilge.com | `/index.xml` ✅ | Tidy modeling / applied ML in R+Python |
| Gwern | gwern.net | `/rss.xml` ✅ | Deep research notes aggregator (links + lab notes) |
| Jack Clark (Import AI) | importai.substack.com | `/feed` ✅ | Anthropic co-founder's AI weeklies |
| Scott Alexander | astralcodexten.substack.com | `/feed` ✅ | ACX long-form science/policy analysis |
| Jeffrey Ding (ChinAI) | chinai.substack.com | `/feed` ✅ | China AI policy/research landscape |
| Zvi Mowshowitz (The Zvi) | thezvi.substack.com | `/feed` ✅ | AI policy/safety mega-posts |
| Holden Karnofsky (Cold Takes) | cold-takes.com | `/feed` ✅ | AI timelines/governance, ex-Open Philanthropy |
| Azeem Azhar (Exponential View) | exponentialview.substack.com | `/feed` ✅ | Tech/AI strategy briefing |
| Casey Newton (Platformer) | platformer.news | `/rss/` ✅ | Tech platform journalism (Ghost) |

## Tier 1 — labs, journals, research orgs (feed verified)

| Source | Feed | Why |
|---|---|---|
| Distill | `distill.pub/rss.xml` ✅ | The interactive ML journal (finished 2021 — backfill as archive; canonical explainers) |
| Sakana AI | `sakana.ai/feed.xml` ✅ | Neo-lab research blog (AI scientist, nature-inspired LLMs) |
| Mistral AI | `mistral.ai/news/rss` ✅ | Frontier open-model releases/research |
| Hugging Face | `huggingface.co/blog/feed.xml` ✅ | Platform research + ecosystem releases |
| BAIR (UC Berkeley) | `bair.berkeley.edu/blog/feed.xml` ✅ | Academic lab blog (RL, robotics, alignment) |
| Transformer Circuits (Anthropic) | `transformer-circuits.pub/feed.xml` ✅ | Mechanistic interpretability threads |
| Together AI | `together.ai/blog/rss.xml` ✅ | Inference research/systems writing |
| PyTorch Blog | `pytorch.org/blog/feed.xml` ✅ | PyTorch ecosystem releases and research engineering |
| Anthropic (news/research) | no RSS found; `anthropic.com/sitemap.xml` ✅ | Frontier lab; needs sitemap-watch (below) |
| Liquid AI | no RSS found; `liquid.ai/sitemap.xml` ✅ | Neo-lab (liquid networks); sitemap-watch |
| Baseten | no RSS found; `baseten.co/sitemap.xml` ✅ | Inference platform engineering; sitemap-watch |

## Tier 2 — verify at implementation time


- **Batch 2 probed 2026-12-20 — feed found:** Sam Altman (`/rss.xml`), Russ
  Cox, Julia Silge (above, Tier 1); Platformer (Ghost `/rss/`).
- **Batch 2 probed — no feed found:** Paul Graham (articles.rss now
  redirects to the homepage; essay-index adapter or HN-only), Go Blog
  (`go.dev/blog/index.xml` 404 from this environment — re-verify; Go team
  blog is Hugo and normally syndicated), Brandur Le Blanc (feed removed;
  sitemap candidate), Tomasz Tunguz (no feed found), Chris Albon (SPA —
  no feed found), NVIDIA Technical Blog, Meta AI blog, Amazon Science,
  AI2, Thinking Machines, World Labs (no publication feed yet), xAI
  (403 to bots; sitemap also blocked), Cohere (RSS unclear but
  `cohere.com/sitemap.xml` verified — sitemap-watch candidate).
- **Batch 2 unreachable from this environment** (feed very likely exists;
  verify where ingest runs): Hamel Husain (`hamel.dev/feed.xml` Hugo
  pattern), Latent Space (`latent.space/feed` Substack pattern),
  Wait But Why (`waitbutwhy.com/feed.xml` WordPress pattern).

- **No feed found in probing** (sitemap or adapter candidates): Chris Olah
  (`colah.github.io` — no feed; sitemap/HN-historical only), Maarten
  Grootendorst (no feed found), Ben Hoyt (`benhoyt.com` — no feed found),
  Armin Ronacher, Vicki Boykis (both unreachable from the build env —
  feeds likely exist), Cohere, Modal, Replicate, xAI (403 to bots),
  Prime Intellect, EleutherAI.
- **“Neo labs”** is not a single publisher — it's the cohort of new
  frontier labs (Sakana, Liquid, Thinking Machines, Periodic Labs,
  World Labs, CuspAI…). Only include labs with a real publication feed
  or sitemap; currently Sakana and Liquid qualify.

## Ingestion design

1. **Standard RSS/Atom (most of Tier 1):** catalog entries only.
   `parseFeed` already handles RSS/Atom, Substack feeds, and GitHub-Pages
   feeds. Add per-publication `HISTORICAL_RULES` (domain queries + allow
   prefixes) so HN discovery works for personal domains too.
2. **New source type `sitemap`** for no-feed labs: reuse
   `enumerateSitemapCandidates` (robots.txt discovery, index expansion,
   allowlist filtering) inside `fetchAllSources`; process only URLs not
   yet in the DB (canonical set), newest-first by `<lastmod>`, capped by
   the same 18-item window for the daily refresh. Archive completeness
   comes from the existing one-off `backfill:archive`.
3. **Archives with no feed** (Colah): one-off sitemap/HN backfill to seed
   the catalogue; daily refresh then relies on HN historical discovery
   until an adapter exists. Decide per source at implementation time.
4. **Backfill:** after adding each source, run
   `backfill:archive --pub=<slug>` (sitemap) and the normal ingest
   (feed + HN enrichment). Dedupe by canonical URL already protects
   against double-counting cross-posts; choose **one canonical domain**
   per person (e.g. Raschka: magazine subdomain, not both).

## Phasing

- **Phase 0 — taxonomy:** `research` topic seed, `kind` field,
  `independent` umbrella company, lab company rows. Re-seed not required
  (topics are catalog-synced; posts pick up `research` from keywords on
  next ingest/backfill — optionally re-run topic assignment via a
  one-off backfill of `post_topics`).
- **Phase 1 — verified feeds (quick wins):** Karpathy, Alammar, Weng,
  Huyen, Yan, Raschka, Willison, Luu, Evans, Bendersky, Marcus, Lambert,
  Chughtai, Narayanan, Mollick, Altman, Cox, Silge, Gwern, Clark, Alexander,
  Ding, Mowshowitz, Karnofsky, Azhar, Newton + Distill, Sakana, Mistral,
  Hugging Face, BAIR, Transformer Circuits, Together AI, PyTorch.
  Catalog + HN rules + ingest
  + targeted backfills.
- **Phase 2 — sitemap-watch source type**, then Anthropic, Liquid,
  Baseten, Cohere/Modal/Replicate if their sitemaps expose article URLs.
- **Phase 3 — no-feed people** (Colah et al.) via sitemap/HN seeding;
  revisit quarterly against the criteria (drop sources that go silent
  for years *and* were never canonical; keep finished archives).

## Acceptance per source

- At least one post ingested with date, excerpt, and image (or a
  documented gap), HN-matched where discussed.
- No duplicate canonical URLs against existing publications.
- Topic assignment includes `research` for lab/paper posts where the
  keywords support it; people blogs mix topics naturally.
