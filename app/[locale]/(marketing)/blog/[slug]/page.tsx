import { Fragment } from "react";
import Image from "next/image";
import NextLink from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { Container } from "@/components/ui";
import {
  ArticleMarkdown,
  CategoryTag,
  EndCta,
  FaqSection,
  PostCard,
  ProductBox,
  ReadingProgress,
  TableOfContents,
} from "@/components/blog";
import { BLOG_POSTS, formatDate, getPost, getPostMeta, imageSize } from "@/lib/blog";
import { SITE_NAME, SITE_URL, articleMetadata } from "@/lib/seo";

/**
 * Blog post (English only). Same URLs as the old WordPress blog: /blog/<slug>.
 * The old trailing-slash form (/blog/<slug>/) gets Next's permanent redirect.
 */

interface PageProps {
  params: Promise<{ locale: string; slug: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return BLOG_POSTS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  const meta = getPostMeta(slug);
  if (!meta) return {};
  return articleMetadata({
    path: `/blog/${meta.slug}`,
    title: meta.title,
    description: meta.description,
    image: meta.ogImage,
    imageAlt: meta.cover.alt,
    publishedTime: meta.publishedAt,
    modifiedTime: meta.updatedAt,
    section: meta.category,
  });
}

const ARTICLE_ID = "article";

export default async function BlogPostPage({ params }: PageProps) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  const { meta } = post;
  const url = `${SITE_URL}/blog/${meta.slug}`;
  const [coverW, coverH] = imageSize(meta.cover.src);
  const related = BLOG_POSTS.filter((p) => p.slug !== meta.slug).map((p) => ({
    meta: p,
    minutes: getPost(p.slug)?.readingMinutes ?? 1,
  }));
  const updated = meta.updatedAt.slice(0, 10) !== meta.publishedAt.slice(0, 10);

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      "@id": `${url}#article`,
      mainEntityOfPage: url,
      headline: meta.title,
      description: meta.description,
      image: [`${SITE_URL}${meta.ogImage}`, `${SITE_URL}${meta.cover.src}`],
      datePublished: meta.publishedAt,
      dateModified: meta.updatedAt,
      articleSection: meta.category,
      wordCount: post.readingMinutes * 230,
      author: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
      publisher: {
        "@type": "Organization",
        name: SITE_NAME,
        url: SITE_URL,
        logo: { "@type": "ImageObject", url: `${SITE_URL}/assets/og-image.png` },
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE_URL}/blog` },
        { "@type": "ListItem", position: 3, name: meta.title, item: url },
      ],
    },
    ...(post.faq.length
      ? [
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "@id": `${url}#faq`,
            mainEntity: post.faq.map((item) => ({
              "@type": "Question",
              name: item.question,
              acceptedAnswer: { "@type": "Answer", text: item.answerText },
            })),
          },
        ]
      : []),
  ];

  return (
    <div className="pb-20 sm:pb-24">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <ReadingProgress targetId={ARTICLE_ID} />

      {/* Header */}
      <header className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 [background:radial-gradient(900px_circle_at_50%_-20%,color-mix(in_oklch,var(--color-primary-500)_12%,transparent),transparent_70%)]"
        />
        <Container size="lg" className="relative pt-10 sm:pt-14">
          <nav aria-label="Breadcrumb" className="mb-8">
            <ol className="flex flex-wrap items-center gap-1.5 text-sm text-[var(--text-tertiary)]">
              <li>
                <NextLink href="/blog" className="transition-colors hover:text-primary-500">
                  Blog
                </NextLink>
              </li>
              <li aria-hidden>
                <ChevronRight className="h-3.5 w-3.5" />
              </li>
              <li className="text-[var(--text-secondary)]">{meta.category}</li>
            </ol>
          </nav>

          <div className="mx-auto max-w-3xl text-center">
            <CategoryTag category={meta.category} />
            <h1 className="mt-5 font-heading text-3xl font-bold leading-[1.15] tracking-tight text-[var(--text-primary)] sm:text-4xl lg:text-5xl">
              {meta.title}
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-[var(--text-secondary)] sm:text-xl">
              {meta.description}
            </p>
            <p className="mt-6 text-sm text-[var(--text-tertiary)]">
              By {SITE_NAME}
              <span aria-hidden className="mx-2">·</span>
              <time dateTime={meta.publishedAt}>{formatDate(meta.publishedAt)}</time>
              {updated && (
                <>
                  <span aria-hidden className="mx-2">·</span>
                  Updated <time dateTime={meta.updatedAt}>{formatDate(meta.updatedAt)}</time>
                </>
              )}
              <span aria-hidden className="mx-2">·</span>
              {post.readingMinutes} min read
            </p>
          </div>

          <div className="mt-10 overflow-hidden rounded-3xl border border-[var(--border-primary)] shadow-2xl shadow-primary-900/10 sm:mt-12">
            <Image
              src={meta.cover.src}
              alt={meta.cover.alt}
              width={coverW}
              height={coverH}
              priority
              sizes="(min-width: 1152px) 1104px, 100vw"
              className="aspect-[16/9] h-auto w-full object-cover"
            />
          </div>
        </Container>
      </header>

      {/* Body + sidebar */}
      <Container size="lg" className="mt-12 sm:mt-16">
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_240px] lg:gap-16">
          <article id={ARTICLE_ID} className="min-w-0 max-w-[720px]">
            <div className="mb-10 lg:hidden">
              <TableOfContents items={post.toc} variant="inline" />
            </div>

            {post.body.map((part, index) => (
              <Fragment key={index}>
                {index > 0 && <ProductBox />}
                <ArticleMarkdown content={part} />
              </Fragment>
            ))}

            {post.faq.length > 0 && <FaqSection items={post.faq} />}

            {post.outro && (
              <div className="mt-16">
                <ArticleMarkdown content={post.outro} />
              </div>
            )}
          </article>

          <aside className="hidden lg:block">
            <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pb-6">
              <TableOfContents items={post.toc} variant="sidebar" />
              <div className="mt-8 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-5">
                <p className="text-sm font-semibold text-[var(--text-primary)]">Escrow your next deal</p>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                  USDT or USDC in a smart contract. 1% fee, max $50.
                </p>
                <NextLink
                  href="/escrows/new"
                  className="mt-4 inline-flex w-full items-center justify-center rounded-xl bg-primary-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-600"
                >
                  Create an escrow
                </NextLink>
              </div>
            </div>
          </aside>
        </div>
      </Container>

      <Container size="lg" className="mt-20">
        <EndCta />

        {related.length > 0 && (
          <section className="mt-20">
            <h2 className="mb-8 font-heading text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              Keep reading
            </h2>
            <div className="grid gap-8 md:grid-cols-2">
              {related.map(({ meta: m, minutes }) => (
                <PostCard key={m.slug} meta={m} minutes={minutes} headingAs="h3" />
              ))}
            </div>
          </section>
        )}
      </Container>
    </div>
  );
}
