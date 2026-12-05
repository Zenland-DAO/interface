import { Rss } from "lucide-react";
import { Container } from "@/components/ui";
import { EndCta, PostCard } from "@/components/blog";
import { BLOG_POSTS, getPost } from "@/lib/blog";
import { SITE_NAME, SITE_URL, pageMetadata } from "@/lib/seo";

/**
 * Blog index (English only, like /usdt-escrow): localized URLs show the same page
 * and the canonical points at https://zen.land/blog.
 */

const PATH = "/blog";

export async function generateMetadata() {
  return {
    ...pageMetadata({
      path: PATH,
      title: "Blog: Crypto Escrow Guides",
      description:
        "Guides to crypto escrow, smart contract security and stablecoin payments: how to trade with strangers online without trusting them first.",
    }),
    alternates: {
      canonical: `${SITE_URL}${PATH}`,
      types: { "application/rss+xml": `${SITE_URL}/blog/feed.xml` },
    },
  };
}

export default function BlogIndexPage() {
  const posts = BLOG_POSTS.map((meta) => ({ meta, minutes: getPost(meta.slug)?.readingMinutes ?? 1 }));
  const [featured, ...rest] = posts;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Blog",
    "@id": `${SITE_URL}${PATH}#blog`,
    url: `${SITE_URL}${PATH}`,
    name: `${SITE_NAME} Blog`,
    publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
    blogPost: posts.map(({ meta }) => ({
      "@type": "BlogPosting",
      headline: meta.title,
      url: `${SITE_URL}/blog/${meta.slug}`,
      datePublished: meta.publishedAt,
      dateModified: meta.updatedAt,
    })),
  };

  return (
    <div className="pb-20 sm:pb-24">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-[var(--border-secondary)]">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 [background:radial-gradient(800px_circle_at_15%_-10%,color-mix(in_oklch,var(--color-primary-500)_14%,transparent),transparent_70%)]"
        />
        <Container size="xl" className="relative py-16 sm:py-20 lg:py-24">
          <p className="mb-4 text-sm font-semibold uppercase tracking-widest text-primary-600 dark:text-primary-400">
            Zenland Blog
          </p>
          <h1 className="max-w-3xl font-heading text-4xl font-bold leading-[1.1] tracking-tight text-[var(--text-primary)] sm:text-5xl lg:text-6xl">
            Guides to safer crypto deals
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-[var(--text-secondary)] sm:text-xl">
            How escrow works on-chain, what keeps smart contract funds safe, and how to pay or get paid in
            stablecoins without trusting a stranger first.
          </p>
          <a
            href="/blog/feed.xml"
            className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-[var(--text-tertiary)] transition-colors hover:text-primary-500"
          >
            <Rss className="h-4 w-4" aria-hidden />
            RSS feed
          </a>
        </Container>
      </section>

      <Container size="xl" className="pt-12 sm:pt-16">
        {featured && <PostCard meta={featured.meta} minutes={featured.minutes} featured priority />}

        {rest.length > 0 && (
          <div className="mt-8 grid gap-8 md:grid-cols-2">
            {rest.map(({ meta, minutes }) => (
              <PostCard key={meta.slug} meta={meta} minutes={minutes} />
            ))}
          </div>
        )}

        <div className="mt-20">
          <EndCta />
        </div>
      </Container>
    </div>
  );
}
