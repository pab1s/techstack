/**
 * Publisher favicon resolution.
 *
 * Each publication has a "brand domain" whose /favicon.ico is the publisher's
 * real favicon. The PublicationMark component loads that first, falls back to
 * Google's favicon service (which caches the same publisher icon for domains
 * that don't serve /favicon.ico), and finally to a generated monogram.
 */
const FAVICON_DOMAIN_BY_PUBLICATION: Record<string, string> = {
  "uber-engineering": "uber.com",
  "netflix-techblog": "netflix.com",
  "meta-engineering": "meta.com",
  "doordash-engineering": "doordash.com",
  "airbnb-tech": "airbnb.com",
  "google-research": "google.com",
  "google-deepmind": "deepmind.google",
  "google-developers": "google.com",
  "google-cloud": "cloud.google.com",
  "spotify-engineering": "spotify.com",
  "stripe-engineering": "stripe.com",
  "cloudflare-blog": "cloudflare.com",
  "github-engineering": "github.com",
  "shopify-engineering": "shopify.com",
  "slack-engineering": "slack.com",
  "discord-engineering": "discord.com",
  "dropbox-tech": "dropbox.com",
  "linkedin-engineering": "linkedin.com",
  "pinterest-engineering": "pinterest.com",
  "instacart-tech": "instacart.com",
  "databricks-engineering": "databricks.com",
  "openai-news": "openai.com",
  "apple-machine-learning": "apple.com",
  "aws-architecture": "aws.amazon.com",
  "microsoft-engineering": "microsoft.com",
  "lyft-engineering": "eng.lyft.com",
  "grab-tech": "grab.com",
  "canva-engineering": "canva.com",
  "supabase-blog": "supabase.com",
  "vercel-news": "vercel.com",
  "ramp-builders": "ramp.com",
  "linear-blog": "linear.app",
  "fly-blog": "fly.io",
  // Apex does not resolve everywhere; the www host serves the favicon.
  "ethan-mollick": "www.oneusefulthing.org",
};

function domainFromUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

export function getFaviconDomain(publicationSlug: string, homepageUrl?: string | null): string | null {
  const domain = FAVICON_DOMAIN_BY_PUBLICATION[publicationSlug] ?? domainFromUrl(homepageUrl);
  // GitHub Pages sites serve no favicon and the fallback service cannot
  // resolve *.github.io subdomains either; go straight to the monogram.
  if (domain?.endsWith(".github.io")) return null;
  return domain;
}

// Domains verified to not serve /favicon.ico (404), to serve HTML instead
// of an icon (gwern.net), or to not resolve from here (oneusefulthing.org
// apex). For these, the favicon service is the primary source instead of
// a guaranteed-broken first attempt that logs a 404 in the console.
const FAVICON_VIA_SERVICE = new Set([
  "discord.com",
  "dropbox.com",
  "databricks.com",
  "supabase.com",
  "danluu.com",
  "juliasilge.com",
  "astralcodexten.com",
  "together.ai",
  "gwern.net",
]);

export function getFaviconUrl(publicationSlug: string, homepageUrl?: string | null): string | null {
  const domain = getFaviconDomain(publicationSlug, homepageUrl);
  if (!domain) return null;
  if (FAVICON_VIA_SERVICE.has(domain)) return getFaviconFallbackUrl(domain);
  return `https://${domain}/favicon.ico`;
}

/** Secondary source used when a publisher does not serve /favicon.ico. */
export function getFaviconFallbackUrl(domain: string | null | undefined): string | null {
  if (!domain) return null;
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`;
}

export function getFaviconFallbackForPublication(
  publicationSlug: string,
  homepageUrl?: string | null,
): string | null {
  return getFaviconFallbackUrl(getFaviconDomain(publicationSlug, homepageUrl));
}
