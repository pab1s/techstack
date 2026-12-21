import { test, expect } from "@playwright/test";

test.describe("Guest discovery", () => {
  test("home page shows the editorial hero and a populated feed", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("The best writing");
    await expect(page.getByLabel("Editor's pick")).toBeVisible();
    await expect(page.locator('section[aria-label="Editor\'s pick"] a[href^="/posts/"]').first()).toBeVisible();

    const articles = page.locator("main article");
    await expect(articles.first()).toBeVisible();
    expect(await articles.count()).toBeGreaterThanOrEqual(4);

    const heading = page.locator("main article h2, main article h3").first();
    const firstTitle = (await heading.innerText()).trim();
    expect(firstTitle.length).toBeGreaterThan(6);
  });

  test("feed preview images fill their thumbnail boxes instead of collapsing", async ({ page }) => {
    await page.goto("/latest");
    const firstArticle = page.locator("main article").first();
    await expect(firstArticle).toBeVisible();

    // The PostImage container (and the <img> or generated cover art inside
    // it) must occupy the thumbnail link's box. Regression: conflicting
    // `relative`/`absolute` classes used to collapse it to height 0, so
    // preview images were fetched but rendered invisibly.
    const heights = await firstArticle.evaluate((article) => {
      const link = article.querySelector('a[href^="/posts/"] > div');
      if (!link) return null;
      const linkRect = (link.parentElement as HTMLElement).getBoundingClientRect();
      const inner = link.querySelector("img") ?? link;
      const innerRect = inner.getBoundingClientRect();
      return { box: linkRect.height, inner: innerRect.height };
    });
    expect(heights).not.toBeNull();
    expect(heights!.box).toBeGreaterThan(40);
    expect(Math.abs(heights!.inner - heights!.box)).toBeLessThanOrEqual(2);
  });

  test("rail navigation goes to Latest and Popular, with real HN signals", async ({ page }) => {
    await page.goto("/");

    const rail = page.getByRole("navigation", { name: "Primary" });
    await rail.getByRole("link", { name: "Latest" }).click();
    await expect(page).toHaveURL(/\/latest$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Fresh from the engineering blogs");
    await expect(page.locator("main article").first()).toBeVisible();

    await rail.getByRole("link", { name: "Popular" }).click();
    await expect(page).toHaveURL(/\/popular$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("What engineers are talking about");
    await expect(page.locator("main article").first()).toContainText(/pts/);

    const hnLink = page.locator('main article a[href*="news.ycombinator.com"]').first();
    await expect(hnLink).toBeVisible();
    await expect(hnLink).toHaveAttribute("href", /news\.ycombinator\.com/);
  });

  test("popular window and topic filters update the URL and results", async ({ page }) => {
    await page.goto("/popular?window=all");
    await expect(page.locator("main article").first()).toBeVisible();

    await page.getByRole("link", { name: "This year", exact: true }).click();
    await expect(page).toHaveURL(/window=year/);

    const firstArticle = page.locator("main article").first();
    if ((await firstArticle.count()) > 0) {
      // Filtering by a topic chip keeps the feed consistent and updates the URL.
      const topicChip = page.locator('a[href*="topic="]').filter({ hasText: /AI & ML|Systems|Data|Security|Backend|Frontend|Mobile|Culture|Product/ }).first();
      await topicChip.click();
      await expect(page).toHaveURL(/topic=/);
    } else {
      await page.goto("/popular?window=all");
      await page.locator('a[href*="topic="]').filter({ hasText: /AI & ML|Systems|Data|Security|Backend|Frontend|Mobile|Culture|Product/ }).first().click();
      await expect(page).toHaveURL(/topic=/);
    }
  });

  test("publications directory opens a publication and company page", async ({ page }) => {
    await page.goto("/publications");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Publications worth your attention");

    const firstPublicationLink = page.locator('main a[href^="/publications/"]').first();
    const href = await firstPublicationLink.getAttribute("href");
    expect(href).toMatch(/^\/publications\/[a-z0-9-]+$/);
    await firstPublicationLink.click();
    await expect(page).toHaveURL(new RegExp(`${href}$`));
    await expect(page.locator("main article, main a[href^='/posts/']").first()).toBeVisible();

    const companyLink = page.locator('main a[href^="/companies/"]').first();
    if ((await companyLink.count()) > 0) {
      await companyLink.click();
      await expect(page).toHaveURL(/\/companies\/[a-z0-9-]+$/);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    }
  });

  test("topics index opens a topic feed", async ({ page }) => {
    await page.goto("/topics");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const topicLink = page.locator('main a[href^="/topics/"]').first();
    const href = await topicLink.getAttribute("href");
    await topicLink.click();
    await expect(page).toHaveURL(new RegExp(`${href}$`));
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("main article").first()).toBeVisible();
  });

  test("search finds real posts and a brief links out to the publisher", async ({ page }) => {
    await page.goto("/latest");
    const firstArticle = page.locator("main article").first();
    await expect(firstArticle).toBeVisible();
    const title = await firstArticle.locator("h2, h3").first().innerText();
    const term = title.split(/\s+/).find((word) => word.length > 4 && /^[A-Za-z]/.test(word)) ?? "engineering";

    await page.goto("/search");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("What are you curious about");
    await page.locator("#search-landing-input").fill(term);
    await page.locator("#search-landing-input").press("Enter");
    await expect(page).toHaveURL(new RegExp(`/search\\?q=${encodeURIComponent(term).replace(/%20/g, "\\+")}`));
    await expect(page.locator("main").getByText(/results? for/i)).toBeVisible();
    const resultArticle = page.locator("main article").first();
    await expect(resultArticle).toBeVisible();

    await resultArticle.locator("a[href^='/posts/']").first().click();
    await expect(page).toHaveURL(/\/posts\/[a-z0-9-]+$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    const outbound = page.locator('main a[href^="http"]').filter({ hasText: /Read the full story on/i }).first();
    await expect(outbound).toBeVisible();
    await expect(outbound).toHaveAttribute("href", /^https?:\/\//);
    await expect(outbound).toHaveAttribute("target", "_blank");
  });

  test("guest library pages show the sign-in gate", async ({ page }) => {
    await page.goto("/following");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("From the teams you follow");
    await expect(page.getByRole("link", { name: /^Sign in$/ }).last()).toBeVisible();
    await expect(page.getByRole("link", { name: /Create a free account/i })).toBeVisible();

    await page.goto("/favorites");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Your reading list, kept close");
    await expect(page.getByText("Keep the good ones")).toBeVisible();
  });

  test("about page explains the sourcing and ranking", async ({ page }) => {
    await page.goto("/about");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("main")).toContainText(/Hacker News/i);
    await expect(page.locator("main")).toContainText(/does not host|doesn.t host|never host|not host/i);
  });
});

test.describe("Accounts and personal library", () => {
  test("new account can follow a publication, save a post and see both persist", async ({ page }) => {
    const email = `reader-${Date.now()}@example.com`;

    await page.goto("/signup");
    await page.getByLabel("Name").fill("Test Reader");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password", { exact: true }).fill("readingroom123");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL(/\/$/, { timeout: 15_000 });

    const rail = page.getByRole("navigation", { name: "Primary" });
    await expect(rail.getByRole("link", { name: "Home" })).toBeVisible();
    await expect(page.locator("main article").first()).toBeVisible();

    // Following: start empty, follow the first suggested publication, then see its posts.
    await rail.getByRole("link", { name: "Following" }).click();
    await expect(page).toHaveURL(/\/following$/);
    await expect(page.getByRole("heading", { name: /Your library is waiting/i })).toBeVisible();
    const followButton = page.getByRole("button", { name: /^Follow$/ }).first();
    await followButton.click();
    await expect(page.locator("main article").first()).toBeVisible({ timeout: 15_000 });
    await page.reload();
    await expect(page.locator("main article").first()).toBeVisible();

    // Favorites: save the first post from Latest.
    await rail.getByRole("link", { name: "Latest" }).click();
    await expect(page).toHaveURL(/\/latest$/);
    const firstArticle = page.locator("main article").first();
    await expect(firstArticle).toBeVisible();
    const savedTitle = (await firstArticle.locator("h2, h3").first().innerText()).trim();
    const saveButton = firstArticle.getByRole("button", { name: "Save to favorites" });
    await saveButton.click();
    await expect(firstArticle.getByRole("button", { name: "Remove from favorites" })).toBeVisible();

    await rail.getByRole("link", { name: "Favorites" }).click();
    await expect(page).toHaveURL(/\/favorites$/);
    await expect(page.locator("main article").first()).toContainText(savedTitle);
    await expect(page.getByText(/saved posts/i).first()).toBeVisible();
    await page.reload();
    await expect(page.locator("main article").first()).toContainText(savedTitle);
  });

  test("sign in page supports the one-click demo account", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: "Sign in to TechStack." })).toBeVisible();
    await page.getByRole("button", { name: /Continue with the demo account/i }).click();
    await expect(page).toHaveURL(/\/$/, { timeout: 15_000 });
    await expect(page.getByRole("button", { name: /Your profile/i })).toBeVisible();
    await page.goto("/following");
    await expect(page.locator("main article").first()).toBeVisible();
  });
});

test.describe("Mobile layout", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("home, navigation drawer and feeds fit a phone screen", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("The best writing");

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);

    await expect(page.getByRole("navigation", { name: "Mobile navigation" })).toBeVisible();
    await page
      .getByRole("navigation", { name: "Mobile navigation" })
      .getByRole("button", { name: "Menu" })
      .click();
    const dialog = page.getByRole("dialog", { name: "Navigation menu" });
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await page
      .getByRole("navigation", { name: "Mobile navigation" })
      .getByRole("button", { name: "Menu" })
      .click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole("link", { name: "Topics" }).click();
    await expect(page).toHaveURL(/\/topics$/);
    await expect(dialog).toBeHidden();

    await page.goto("/publications");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const pubOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(pubOverflow).toBeLessThanOrEqual(1);

    await page.goto("/popular?window=all");
    await expect(page.locator("main article").first()).toBeVisible();
    const popOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(popOverflow).toBeLessThanOrEqual(1);
  });

  // Viewport budgets from docs/mobile-depuration-plan.md §3.3.
  test("chrome fits its height and touch-target budgets on feeds", async ({ page }) => {
    await page.goto("/latest");
    await expect(page.locator("main article").first()).toBeVisible();

    const budgets = await page.evaluate(() => {
      const header = document.querySelector("header");
      const nav = document.querySelector('nav[aria-label="Mobile navigation"]');
      const firstArticle = document.querySelector("main article");
      const chromeTargets = [
        ...(header?.querySelectorAll("a, button") ?? []),
        ...(nav?.querySelectorAll("a, button") ?? []),
      ].map((el) => el.getBoundingClientRect().height);
      return {
        headerHeight: header?.getBoundingClientRect().height ?? 0,
        navHeight: nav?.getBoundingClientRect().height ?? 0,
        firstArticleTop: firstArticle?.getBoundingClientRect().top ?? 0,
        minChromeTarget: Math.min(...chromeTargets),
      };
    });

    expect(budgets.headerHeight).toBeLessThanOrEqual(53);
    expect(budgets.navHeight).toBeLessThanOrEqual(53);
    expect(budgets.firstArticleTop).toBeLessThanOrEqual(300);
    expect(budgets.minChromeTarget).toBeGreaterThanOrEqual(40);
  });

  // Chrome only offers installation when the manifest meets its
  // criteria (name, standalone display, icons >= 144px); guard it.
  test("serves an installable web app manifest", async ({ page }) => {
    const response = await page.request.get("/manifest.webmanifest");
    expect(response.ok()).toBeTruthy();

    const manifest = await response.json();
    expect(manifest.name).toBe("TechStack");
    expect(manifest.short_name).toBe("TechStack");
    expect(manifest.start_url).toBe("/");
    expect(manifest.display).toBe("standalone");
    expect(manifest.icons.length).toBeGreaterThanOrEqual(2);

    for (const icon of manifest.icons) {
      expect(Number(icon.sizes.split("x")[0])).toBeGreaterThanOrEqual(144);
      const iconResponse = await page.request.get(icon.src);
      expect(iconResponse.ok()).toBeTruthy();
    }
  });
});

test.describe("Mobile layout (small phone)", () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test("home fits a small phone without horizontal overflow", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("main article").first()).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    await expect(page.getByRole("navigation", { name: "Mobile navigation" })).toBeVisible();
  });
});
