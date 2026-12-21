import type { getDb } from "../db";
import { COMPANY_SEEDS, PUBLICATION_SEEDS, TOPIC_SEEDS } from "../catalog";

export type Db = ReturnType<typeof getDb>;

export function syncCatalog(db: Db): void {
  const upsertTopic = db.prepare(
    `INSERT INTO topics (slug, name, description, accent, icon)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(slug) DO UPDATE SET
       name = excluded.name,
       description = excluded.description,
       accent = excluded.accent,
       icon = excluded.icon`,
  );
  const upsertCompany = db.prepare(
    `INSERT INTO companies (slug, name, website_url, description, accent)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(slug) DO UPDATE SET
       name = excluded.name,
       website_url = excluded.website_url,
       description = excluded.description,
       accent = excluded.accent`,
  );
  const getCompanyId = db.prepare("SELECT id FROM companies WHERE slug = ?");
  const upsertPublication = db.prepare(
    `INSERT INTO publications
       (company_id, slug, name, tagline, description, homepage_url, feed_url, feed_kind, kind, adapter, logo_text, accent, active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
     ON CONFLICT(slug) DO UPDATE SET
       company_id = excluded.company_id,
       name = excluded.name,
       tagline = excluded.tagline,
       description = excluded.description,
       homepage_url = excluded.homepage_url,
       feed_url = excluded.feed_url,
       feed_kind = excluded.feed_kind,
       kind = excluded.kind,
       adapter = excluded.adapter,
       logo_text = excluded.logo_text,
       accent = excluded.accent,
       active = 1`,
  );

  const run = db.transaction(() => {
    for (const topic of TOPIC_SEEDS) {
      upsertTopic.run(topic.slug, topic.name, topic.description, topic.accent, topic.icon);
    }
    for (const company of COMPANY_SEEDS) {
      upsertCompany.run(company.slug, company.name, company.websiteUrl, company.description, company.accent);
    }
    for (const publication of PUBLICATION_SEEDS) {
      const company = getCompanyId.get(publication.companySlug) as { id: number } | undefined;
      if (!company) throw new Error(`Unknown company slug ${publication.companySlug} for ${publication.slug}`);
      upsertPublication.run(
        company.id,
        publication.slug,
        publication.name,
        publication.tagline,
        publication.description,
        publication.homepageUrl,
        publication.feedUrl,
        publication.feedKind,
        publication.kind ?? "company",
        publication.adapter ?? null,
        publication.logoText,
        publication.accent,
      );
    }
  });
  run();
}
