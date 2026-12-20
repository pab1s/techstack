import type { MetadataRoute } from "next";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const db = getDb();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: "hourly", priority: 1 },
    { url: `${base}/latest`, lastModified: now, changeFrequency: "hourly", priority: 0.9 },
    { url: `${base}/popular`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/publications`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/topics`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
  ];

  const publications = db
    .prepare("SELECT slug, COALESCE(last_success_at, created_at) AS updated FROM publications WHERE active = 1")
    .all() as Array<{ slug: string; updated: string }>;
  const companies = db.prepare("SELECT slug FROM companies").all() as Array<{ slug: string }>;
  const topics = db.prepare("SELECT slug FROM topics").all() as Array<{ slug: string }>;
  const posts = db
    .prepare("SELECT slug, published_at FROM posts ORDER BY published_at DESC LIMIT 2000")
    .all() as Array<{ slug: string; published_at: string }>;

  return [
    ...staticRoutes,
    ...publications.map((publication) => ({
      url: `${base}/publications/${publication.slug}`,
      lastModified: new Date(publication.updated),
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    ...companies.map((company) => ({
      url: `${base}/companies/${company.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
    ...topics.map((topic) => ({
      url: `${base}/topics/${topic.slug}`,
      changeFrequency: "daily" as const,
      priority: 0.6,
    })),
    ...posts.map((post) => ({
      url: `${base}/posts/${post.slug}`,
      lastModified: new Date(post.published_at),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
