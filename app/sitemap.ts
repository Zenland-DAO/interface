import type { MetadataRoute } from "next";
import { BLOG_POSTS } from "@/lib/blog";

/**
 * Generate sitemap.xml for search engine crawlers
 *
 * Includes:
 * - Marketing pages with localized versions (hreflang)
 * - Public app pages (agents, escrow creation, verification)
 * - English-only content pages (USDT escrow, blog)
 *
 * @see https://nextjs.org/docs/app/api-reference/file-conventions/metadata/sitemap
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://zen.land";
  const locales = ["en", "es", "zh", "pt", "ru", "id", "vi"];
  const defaultLocale = "en";

  // Marketing pages (relative to locale, with localization support)
  const marketingPages = [
    { path: "", priority: 1.0, changeFrequency: "weekly" as const },
    { path: "/privacy", priority: 0.3, changeFrequency: "yearly" as const },
    { path: "/terms", priority: 0.3, changeFrequency: "yearly" as const },
    { path: "/agent-tos", priority: 0.3, changeFrequency: "yearly" as const },
  ];

  // Public pages without localized versions (app pages, English-only content)
  const appPages = [
    { path: "/usdt-escrow", priority: 0.9, changeFrequency: "monthly" as const },
    { path: "/agents", priority: 0.8, changeFrequency: "daily" as const },
    {
      path: "/agents/register",
      priority: 0.7,
      changeFrequency: "monthly" as const,
    },
    {
      path: "/escrows/new",
      priority: 0.8,
      changeFrequency: "monthly" as const,
    },
    { path: "/verify", priority: 0.6, changeFrequency: "monthly" as const },
  ];

  const sitemap: MetadataRoute.Sitemap = [];

  // Generate entries for each marketing page in each locale
  for (const page of marketingPages) {
    // Create alternates for hreflang
    // English (default locale) uses root URL without /en prefix (localePrefix: 'as-needed')
    const alternates: Record<string, string> = {};
    for (const locale of locales) {
      alternates[locale] = locale === defaultLocale
        ? `${baseUrl}${page.path || "/"}`
        : `${baseUrl}/${locale}${page.path}`;
    }
    alternates["x-default"] = `${baseUrl}${page.path || "/"}`;

    // Add entry for each locale
    for (const locale of locales) {
      const url = locale === defaultLocale
        ? `${baseUrl}${page.path || "/"}`
        : `${baseUrl}/${locale}${page.path}`;

      sitemap.push({
        url,
        lastModified: new Date(),
        changeFrequency: page.changeFrequency,
        priority: page.priority,
        alternates: {
          languages: alternates,
        },
      });
    }
  }

  // Add public app pages (no localization)
  for (const page of appPages) {
    sitemap.push({
      url: `${baseUrl}${page.path}`,
      lastModified: new Date(),
      changeFrequency: page.changeFrequency,
      priority: page.priority,
    });
  }

  // Blog (English only, unlocalized canonical URLs)
  const lastPost = BLOG_POSTS.map((post) => post.updatedAt).sort().at(-1);
  sitemap.push({
    url: `${baseUrl}/blog`,
    lastModified: lastPost ? new Date(lastPost) : new Date(),
    changeFrequency: "weekly",
    priority: 0.7,
  });
  for (const post of BLOG_POSTS) {
    sitemap.push({
      url: `${baseUrl}/blog/${post.slug}`,
      lastModified: new Date(post.updatedAt),
      changeFrequency: "monthly",
      priority: 0.7,
    });
  }

  return sitemap;
}
