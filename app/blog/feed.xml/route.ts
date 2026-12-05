import { BLOG_POSTS } from "@/lib/blog";
import { SITE_NAME, SITE_URL } from "@/lib/seo";

/**
 * RSS 2.0 feed for zen.land/blog, built at build time.
 *
 * Lives outside `app/[locale]` because the locale middleware skips paths with a
 * dot. The old WordPress feed (/blog/feed/) redirects here (next.config.ts).
 */

export const dynamic = "force-static";

function xml(text: string) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function GET() {
  const items = BLOG_POSTS.map((post) => {
    const url = `${SITE_URL}/blog/${post.slug}`;
    return `    <item>
      <title>${xml(post.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${new Date(post.publishedAt).toUTCString()}</pubDate>
      <category>${xml(post.category)}</category>
      <description>${xml(post.description)}</description>
      <enclosure url="${SITE_URL}${post.ogImage}" type="image/jpeg" length="0" />
    </item>`;
  }).join("\n");

  const lastBuild = BLOG_POSTS.map((p) => p.updatedAt).sort().at(-1) ?? new Date().toISOString();

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${SITE_NAME} Blog</title>
    <link>${SITE_URL}/blog</link>
    <description>Guides to crypto escrow, smart contract security and stablecoin payments.</description>
    <language>en</language>
    <lastBuildDate>${new Date(lastBuild).toUTCString()}</lastBuildDate>
    <atom:link href="${SITE_URL}/blog/feed.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;

  return new Response(body, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
