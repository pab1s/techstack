# Plan: depurate the mobile view

Goal: on phones (`<lg`, especially ~360–430px wide), spend the viewport on
**content** — bigger, legible cards/images and thumb-reachable controls —
instead of stacked chrome, duplicated navigation, and desktop patterns
ported down. Desktop (`lg+`: 80px icon rail + right rail) is untouched.

Non-goals: no new dependencies, no analytics/tracking (the about page
promises none), no infinite scroll (pagination stays — see HN evidence),
no change to the container-query system (`@sm/@md` in `PostCard`).

## 1. Audit: where the phone viewport goes today

Measured 2026-12-21 at 390×844 (Playwright, dev server):

| Item | Measured | Source |
|---|---|---|
| `TopBar` (sticky) | **76px** | `TopBar.tsx:13` `h-[76px]` |
| `MobileNav` (fixed bottom) | **59px** + safe-area | `MobileNav.tsx:20` `h-[58px]` |
| Chrome total | **135px = 16% of viewport height** before any content | |
| First card on `/latest` | starts at **y=443** | heading + chips + filters stack |
| First card on `/popular` | starts at **y=505** | + window chips |
| Feed `PostCard` height | **189px**, thumb 96×64px, excerpt **not rendered** (non-compact) | `PostCard.tsx:71-82` |
| Hero (`FeaturedPostCard`) | 356×223px, headline overlaid on the publisher image | screenshot: meta text collides with image's burned-in text |

Duplication stack on every feed page, top to bottom: 76px top bar
(hamburger + logo + theme + search) → topic chips **with desktop chevron
scroll buttons** (`TopicChips.tsx:63-116`, 32px targets) → hero or a
36–46px serif heading + description paragraph → publication `<select>`
full-width (`FeedFilters.tsx:80-103`, 32px) → "Showing 1–12…" line →
cards. At the bottom: `main pb-24` **and** footer `pb-24`
(`AppShell.tsx:21-22`) = ~192px of dead space around the footer.

Touch targets below 44px are pervasive: top-bar buttons 36px
(`TopBar.tsx`, `ThemeToggle.tsx`), `FavoriteButton` icon 32px,
`HnBadge` 24px, topic chips 24–32px, `buttonClasses("sm")` 32px
(`ui/button.ts:17`), `FollowButton sm` 32px.

Inputs below 16px font trigger iOS focus-zoom: publication filter
select (12px), directory search (13.5px), auth inputs (14px,
`AuthForm.tsx:126`), `SearchBox` (15px). `SearchForm` lg is already
16px — correct.

Other catches:

- `layout.tsx:49-56` viewport has no `viewportFit: "cover"`, so
  `pb-[env(safe-area-inset-bottom)]` in `MobileNav` evaluates to 0 on
  notched iPhones.
- Diagram previews (`PostImage.tsx:34` — PNG/SVG/GIF `object-contain`)
  at 96px wide are illegible (screenshot: Sakana card is a white box
  with a tiny mark). Photos crop fine at thumbnail size; diagrams don't.
- `posts/[slug]` renders the "original" card twice on mobile
  (`lg:hidden` duplicate at the very bottom, after related posts) and
  the Follow CTA exists in the brief callout **and** that card.
- `SidebarDrawer` (`Sidebar.tsx:255-279`) has no Esc-to-close, no
  scroll lock, no focus return.

Navigation duplication (destinations × surfaces):

| Destination | Bottom bar | Drawer (hamburger) | Desktop rail |
|---|---|---|---|
| Home, Popular, Following | ✓ | ✓ | ✓ |
| Favorites | ✓ ("Saved") | ✓ ("Favorites") | ✓ |
| Latest | ✗ | ✓ | ✓ |
| Topics | ✗ | ✓ | ✓ |
| Publications | ✓ ("Explore") | ✓ | ✓ |
| Profile / theme / sign-out | ✗ | ✓ | ✓ (avatar menu) |

So the intuition "the sidebar already exists on mobile" is half-true:
the drawer exists, but it is **hidden behind a top-left hamburger** —
the hardest thumb position on modern phones — while Latest/Topics are
only reachable there. Removing the bottom bar as-is would make primary
navigation hidden-only.

## 2. HN research (accessed 2026-12-21 via HN Algolia API)

| Thread (points/comments) | Takeaway for TechStack |
|---|---|
| NN/g "The hamburger-menu icon today" — [HN 44299354](https://news.ycombinator.com/item?id=44299354) (109/174), article 2025-06-13 | Hidden nav: less engagement, lower success, slower tasks, lower satisfaction (NN/g 2015–16 studies). Icon is recognizable now in top-left, **but interaction cost remains**; label it "Menu"; "If you don't need to hide navigation, don't"; always provide additional navigation methods. |
| Smashing "Bottom Navigation Pattern on Mobile Web Pages" — [HN 20865929](https://news.ycombinator.com/item?id=20865929) | Thumb-zone data (Hoober/Clark: ~49% one-handed, 75% one-thumb; top of large phones effectively unreachable). Tap bar = 3–5 top-level items. NN/g: hidden-only nav used 57% of cases vs **combo (tab bar + hamburger) 86%**. A text label next to the icon reportedly raised engagement 75%. Keep logo non-fixed; respect iOS safe area/home indicator. |
| "The Hamburger Menu Doesn't Work" — [HN 10036061](https://news.ycombinator.com/item?id=10036061) (484/174) | Canonical HN thread: discoverability cost of hidden primary nav. |
| "The core problem with hamburger menus" — [HN 35833163](https://news.ycombinator.com/item?id=35833163) (161/256) | Counterpoint worth heeding: don't just move clutter into a hamburger. Commenters also flag Android gesture-nav collisions with bottom bars (keep clearance/safe-area). |
| "Using hamburger menus? Try sausage links" — [HN 30697719](https://news.ycombinator.com/item?id=30697719) (190/199) | Visible text links beat hidden menus for primary destinations — the basis for Option B's in-feed tabs. (Desktop mouse complaints in-thread don't apply to a touch-only treatment.) |
| "In defence of the hamburger menu" — [HN 10914107](https://news.ycombinator.com/item?id=10914107) (40/53) | Familiarity/standard-position defence: acceptable for **secondary** navigation, which is exactly the recommended split. |
| Show HN "Hacker Feed" — [HN 19823437](https://news.ycombinator.com/item?id=19823437) | Counterweight to "bigger images": "feeds that take 1/2 page or more on my mobile to cover one item… HN is super nice because it is so condensed." Full-width 16:9 per card ≈ 1 card/screen → scanning fatigue. Size must be selective, not uniform. |
| "Please stop making infinite scrolling websites" [HN 9416017](https://news.ycombinator.com/item?id=9416017) (197/94); "Why infinite-scrolling… destroying content consumption" [HN 7048474](https://news.ycombinator.com/item?id=7048474) (119/76) | Keep the existing 12/page pagination — don't trade it for infinite scroll during depuration. |
| "Mobile Safari won't allow usable bottom navigation for web apps" — [HN 19080644](https://news.ycombinator.com/item?id=19080644) (WebKit bug 194235) | Fixed bottom bars interact badly with Safari's collapsing URL bar — test on real iOS Safari; keep bar height + safe-area generous. |

Bottom line: HN consensus is **not** "delete the bottom bar." It is
"one visible primary nav in the thumb zone (3–5 items); hide only
secondary nav; label it." That points to Option A below.

## 3. Decisions

### 3.1 Navigation: remove the *duplication*, not the bottom bar

**Option A (recommended) — slim combo bar.**

- Bottom bar: **Home · Popular · Following · Favorites · Menu** (52px +
  safe-area, 10.5px labels, 20px icons). The first four are today's
  destinations (fix "Saved"/"Explore" label mismatches); **Menu**
  (labelled, per NN/g) opens the existing `SidebarDrawer`, which keeps
  Latest, Topics, Publications, Profile, theme, sign-out as secondary.
- Delete the top-left hamburger; `TopBar` loses `onOpenMenu`. `AppShell`
  passes `onOpenMenu` to `MobileNav` instead.
- Net: one thumb-reachable entry point per destination, drawer content
  unchanged, top bar can shrink (nothing left but logo/theme/search).
- Phase-2b experiment (only after A is stable): hide bar on
  scroll-down / show on scroll-up (respect `prefers-reduced-motion`;
  always visible at page top/bottom and while drawer is open). Worth
  ~52px while reading; riskier for discoverability — ship behind the
  hallway test in §5, not by default.

**Option B — no bottom bar (the "sidebar exists" hypothesis, done properly).**
Delete `MobileNav`; label the hamburger button "Menu" (NN/g fix);
add visible sausage-link tabs (Home/Latest/Popular/Following/Saved)
sticky under a slimmed top bar on feed routes only. Frees the bottom
52px but stacks ~92px of sticky chrome at the **top** — worst thumb
zone — and switching feeds mid-scroll needs scroll-to-top. Only choose
if hallway testing shows users rarely switch feeds mid-session.

**Option C — keep both, just relabel.** Rejected: it preserves the
duplicate entry points and the unreachable hamburger.

Decision gate: 5-user hallway test on a real phone (tasks: "go to
Popular", "find Topics", "open your saved posts") timed for A vs B.
No analytics may be added for this (site promises no trackers).

### 3.2 Cards and images: bigger, but selectively

Uniform full-width images are the wrong default (Hacker Feed thread;
12 posts/page would become ~30 screens of scroll). Instead, size by
image type — `PostImage` already knows `isDiagram`:

- **Diagram previews** (PNG/SVG/GIF, `object-contain`): full-width
  mobile card image, `aspect-[16/9]`, on white. At 96px a chart is
  unreadable; at ~358px it is the content. This is the biggest
  legibility win available.
- **Photo previews**: keep a row layout but enlarge the thumb
  (96→128px, `aspect-[4/3]`) and let the title use the freed width.
- **No image** (`CoverArt` letter tile): keep compact row — a
  full-width tile is empty space.
- Title below the image at full width (20px, ~2 lines instead of 3),
  excerpt `line-clamp-2` on mobile (currently dropped entirely in
  non-compact cards), single meta row: publication · date ·
  `HnBadge` · favorite. Estimated card height ~190px (row) / ~300px
  (diagram) vs 189px today for everything.
- Implement via container queries (the existing system): base styles =
  mobile stacked card, `@md:` = today's side-by-side row. All card
  surfaces go through `@container` wrappers (`FeedPage`, `PostList`),
  so search/related/topic lists follow automatically.
- Bandwidth note: preview URLs are hotlinked originals; enlarging the
  CSS box downloads nothing extra (same `<img>`), only decode cost
  grows. Lazy loading is already on for cards; keep `eager` hero-only.

**Hero (`FeaturedPostCard`)**: below `@sm`, put the headline **below**
the image on paper background instead of overlaying it (screenshot
shows meta colliding with burned-in image text). Image stays clean
16:9; badges move into the text block. Desktop overlay unchanged.

**Density toggle** (comfortable/compact, `localStorage`): defer —
only if hallway testing splits on card size. It's new UI surface;
the type-based rule above may make it unnecessary.

### 3.3 Chrome budgets (acceptance criteria, enforced in §5 tests)

| Budget at 390×844 | Today | Target |
|---|---|---|
| Sticky top bar | 76px | ≤52px |
| Bottom bar (incl. safe-area) | 59px+ | 52px+safe-area |
| First `/latest` card | y=443 | ≤ y=300 |
| Interactive targets | many 24–36px | ≥40px; primary nav ≥48px |
| Text inputs (mobile) | 12–15px → iOS zoom | 16px |
| Dead space around footer | ~192px | one 24px pad |

## 4. Phased implementation (one PR per phase, independently revertible)

### PR1 — silent fixes, no visual redesign
- `src/app/layout.tsx`: add `viewportFit: "cover"` to `viewport`.
- `AppShell.tsx`: remove the duplicated bottom padding (keep footer's).
- Inputs ≥16px on mobile: `FeedFilters` select, `PublicationDirectory`
  search, `AuthForm` inputs, `SearchBox` (`text-[16px]` below `lg`).

### PR2 — chrome depuration (top of feed)
- `TopBar.tsx`: height 76→52px (fallback too); buttons 36→44px hit
  area, icons 18→20px. (Hamburger removed later in PR3.)
- `TopicChips.tsx`: drop chevron buttons below `lg` (touch swipe +
  edge fade only); chips `h-8`→`h-10`, scroll-snap, bleed to edges
  (`-mx-4 px-4`) on mobile.
- `FeedFilters.tsx`: window chips `h-7`→`h-10`; publication select
  moves onto the "Showing…" row at `h-10` (one meta line on mobile;
  hide the caption sentence below `sm`).
- `FeedPage.tsx`: non-home headings — title 36→28px and description
  hidden below `sm` (clamping it still left the first card at y=351,
  over the ≤300 budget; the eyebrow + title carry the meaning);
  pagination buttons `h-9`→`h-11` on mobile.

### PR3 — navigation combo (Option A)
- `nav.ts`: bottom-bar items become Home/Popular/Following/Favorites
  with consistent labels (drop "Saved"/"Explore" aliases).
- `MobileNav.tsx`: add Menu tab (button, `aria-haspopup="dialog"`)
  invoking `onOpenMenu`; height 58→52px, labels 9.5→10.5px, icons
  18→20px; keep `env(safe-area-inset-bottom)`.
- `TopBar.tsx`: remove hamburger button + `onOpenMenu` prop;
  `TopBarFallback` height sync.
- `AppShell.tsx`: wire `onOpenMenu` into `MobileNav`.
- `Sidebar.tsx` drawer: Esc-to-close, body scroll lock, focus return
  to the Menu tab on close.
- Update `tests/app.spec.ts` mobile test (no "Open navigation menu"
  button; open drawer via Menu tab).

### PR4 — mobile card v2
- `PostCard.tsx`: diagram/full-width variant and larger photo thumb
  per §3.2 (base = stacked, `@md:` = current row); excerpt visible on
  mobile; meta row single line.
- `PostImage.tsx`: expose the variant (it already computes
  `isDiagram`); keep lazy/eager semantics.
- `FeaturedPostCard.tsx`: text-below-image layout below `@sm`.
- Verify compact cards (search results, related) still read well.

### PR5 — touch-target & duplication sweep
- `FavoriteButton` icon 32→40px; `HnBadge` link height ≥36px;
  topic chips in cards 24→32px; `buttonClasses("sm")` 32→36px
  (desktop-safe); `FollowButton sm` 32→40px on coarse pointers.
- `posts/[slug]/page.tsx`: drop the mobile duplicate `originalCard`
  (publication/follow/links already in the brief callout + "In this
  brief"); keep the desktop sidebar instance.
- `publications/[slug]/page.tsx`: mobile `asideCards` — keep, but
  render "Most discussed" before the archive instead of after it.
- `PublicationDirectory.tsx`: topic filter buttons become a
  horizontal scroll row on mobile (today they wrap into ~4 rows).

### Optional PR6 — density toggle / hide-on-scroll bar
Only on hallway-test evidence (§5). Both are small, isolated:
toggle = `PostCard` variant prop + `localStorage` (theme-toggle pattern);
hide-on-scroll = transform on `MobileNav` with reduced-motion guard.

## 5. Validation

1. **Playwright geometry budgets** (extend the `Mobile layout` describe
   in `tests/app.spec.ts`; it already runs at 390×844):
   - no horizontal overflow at 390 and 360 widths on `/`, `/latest`,
     `/popular`, a post brief, `/publications`, `/search`;
   - header height ≤52px, bottom bar ≤52px (+safe-area);
   - first article `y ≤ 300` on `/latest`;
   - every `button`/`a` in the mobile chrome has height ≥40px;
   - drawer opens via Menu tab, closes on Esc and on link click.
2. **Screenshots** at 390×844 and 360×740, light + dark, for `/`,
   `/latest`, a post brief: eyeball card legibility (diagram vs
   photo), hero text collision gone, no clipped bottom-bar labels.
3. **Real-device checks**: iOS Safari (URL-bar collapse + home
   indicator with `viewportFit`), Android gesture navigation
   (bottom-bar collision), iOS input focus (no zoom).
4. **Hallway test** (5 users, own phones): the §3.1 tasks, timed;
   decides Option A vs B and whether PR6 is warranted.
5. **Regression**: `npm run typecheck && npm run lint && npm run build
   && npm run test:e2e` (desktop suite must stay green; desktop
   screenshots at 1440×900 unchanged).

## 6. Risks / open questions

- Safari's dynamic toolbar + fixed bottom bar: the bar may jump
  during scroll (WebKit bug 194235). Mitigation if observed: hide-on-
  scroll (PR6) actually helps; do not use `100dvh` tricks without
  testing.
- Android gesture bar: safe-area inset is often small; bar text/icons
  must not sit under the gesture pill — keep ≥52px bar and test.
- Bigger diagram images: some publisher PNGs are huge; decode/memory
  cost on low-end phones. Lazy loading + aspect boxes prevent CLS;
  monitor via the 360px screenshot pass rather than adding an image
  proxy (hotlinked originals, no resizing today).
- Removing the hamburger changes an existing e2e locator
  (`tests/app.spec.ts:220`, "Open navigation menu"). The README demo
  GIF is desktop-only, so no screenshot re-shoot is needed there.
- Label length: "Favorites" at 10.5px in a 1/5-width tab (~72px at
  360px viewport) is tight — test at 360px; fallback label "Saved"
  **consistently** in drawer + bar (pick one term everywhere).
