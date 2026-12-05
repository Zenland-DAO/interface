import Image from "next/image";
import NextLink from "next/link";
import { ArrowRight, Check, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui";
import { type BlogPostMeta, type FaqItem, FAQ_ID, formatDate, imageSize } from "@/lib/blog";
import { ArticleMarkdown } from "./ArticleMarkdown";

/** Category pill shared by cards and post headers. */
export function CategoryTag({ category }: { category: string }) {
  return (
    <span className="inline-flex items-center rounded-full bg-primary-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary-600 dark:text-primary-400">
      {category}
    </span>
  );
}

export function PostMetaLine({ meta, minutes }: { meta: BlogPostMeta; minutes: number }) {
  return (
    <p className="text-sm text-[var(--text-tertiary)]">
      <time dateTime={meta.publishedAt}>{formatDate(meta.publishedAt)}</time>
      <span aria-hidden className="mx-2">·</span>
      {minutes} min read
    </p>
  );
}

/** Product box shown where a post has a `<!-- cta -->` marker. */
export function ProductBox() {
  return (
    <aside className="my-10 overflow-hidden rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-secondary)]">
      <div className="p-6 sm:p-8">
        <p className="font-heading text-xl font-semibold text-[var(--text-primary)]">
          Looking for an escrow, not just an explanation?
        </p>
        <p className="mt-3 text-[16px] leading-relaxed text-[var(--text-secondary)]">
          Zenland is a non-custodial crypto escrow service on Ethereum. The buyer locks USDT or USDC in a
          smart contract, the seller delivers, and the buyer releases the funds. If something goes wrong, a
          staked dispute agent decides how the funds are split.
        </p>
        <ul className="mt-5 grid gap-2 sm:grid-cols-3">
          {["1% fee, min $0.50, max $50", "No KYC: connect a wallet", "Funds stay in the contract"].map(
            (point) => (
              <li key={point} className="flex items-start gap-2 text-sm text-[var(--text-primary)]">
                <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-success-500" aria-hidden />
                {point}
              </li>
            ),
          )}
        </ul>
        <div className="mt-6 flex flex-wrap gap-3">
          <NextLink href="/escrows/new">
            <Button size="md" className="group">
              Create an escrow
              <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Button>
          </NextLink>
          <NextLink href="/usdt-escrow">
            <Button size="md" variant="outline">
              How USDT escrow works
            </Button>
          </NextLink>
        </div>
      </div>
    </aside>
  );
}

/** FAQ accordion. Native <details>, so it works without JavaScript and the answers stay in the HTML. */
export function FaqSection({ items }: { items: FaqItem[] }) {
  return (
    <section aria-labelledby={FAQ_ID} className="mt-16">
      <h2
        id={FAQ_ID}
        className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)] mb-6 scroll-mt-24"
      >
        Frequently asked questions
      </h2>
      <div className="divide-y divide-[var(--border-primary)] rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-primary)]">
        {items.map((item) => (
          <details key={item.question} className="group px-6">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-left text-[17px] font-semibold text-[var(--text-primary)] [&::-webkit-details-marker]:hidden">
              {item.question}
              <ChevronDown
                aria-hidden
                className="h-5 w-5 flex-shrink-0 text-[var(--text-tertiary)] transition-transform group-open:rotate-180"
              />
            </summary>
            <div className="pb-4 [&_p]:text-[16px]">
              <ArticleMarkdown content={item.answer} />
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}

/** Closing call to action under every post and on the blog index. */
export function EndCta() {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary-600 to-primary-800 px-6 py-12 text-center sm:px-12 sm:py-16">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-30 [background:radial-gradient(600px_circle_at_20%_0%,white,transparent_60%)]"
      />
      <div className="relative">
        <p className="font-heading text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Make your next deal trustless
        </p>
        <p className="mx-auto mt-4 max-w-xl text-lg text-white/80">
          Lock USDT or USDC in a smart contract, release on delivery, and let a staked agent settle disputes.
          1% fee, capped at $50.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <NextLink
            href="/escrows/new"
            className="group inline-flex items-center rounded-xl bg-white px-6 py-3 font-semibold text-primary-700 shadow-lg transition hover:bg-primary-50"
          >
            Create an escrow
            <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
          </NextLink>
          <a
            href="https://docs.zen.land/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center rounded-xl border border-white/30 px-6 py-3 font-semibold text-white transition hover:bg-white/10"
          >
            Read the docs
          </a>
        </div>
      </div>
    </section>
  );
}

/** Post card for the index and "related" lists. `featured` is the large horizontal variant. */
export function PostCard({
  meta,
  minutes,
  featured = false,
  priority = false,
  headingAs: Heading = "h2",
}: {
  meta: BlogPostMeta;
  minutes: number;
  featured?: boolean;
  priority?: boolean;
  headingAs?: "h2" | "h3";
}) {
  const [width, height] = imageSize(meta.cover.src);
  return (
    <article
      className={`group relative flex overflow-hidden rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-primary)] transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-primary-500/5 ${
        featured ? "flex-col lg:flex-row" : "flex-col"
      }`}
    >
      <div className={`relative overflow-hidden bg-[var(--bg-tertiary)] ${featured ? "lg:w-[58%]" : ""}`}>
        <Image
          src={meta.cover.src}
          alt={meta.cover.alt}
          width={width}
          height={height}
          priority={priority}
          sizes={featured ? "(min-width: 1024px) 700px, 100vw" : "(min-width: 768px) 560px, 100vw"}
          className="aspect-[16/9] h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </div>
      <div className={`flex flex-1 flex-col p-6 sm:p-8 ${featured ? "lg:justify-center lg:p-12" : ""}`}>
        <div className="mb-4">
          <CategoryTag category={meta.category} />
        </div>
        <Heading
          className={`font-heading font-bold tracking-tight text-[var(--text-primary)] ${
            featured ? "text-2xl sm:text-3xl lg:text-4xl" : "text-xl sm:text-2xl"
          }`}
        >
          <NextLink href={`/blog/${meta.slug}`} className="after:absolute after:inset-0">
            {meta.title}
          </NextLink>
        </Heading>
        <p className={`mt-3 text-[var(--text-secondary)] leading-relaxed ${featured ? "text-lg" : "line-clamp-3"}`}>
          {meta.description}
        </p>
        <div className="mt-auto flex items-center justify-between pt-6">
          <PostMetaLine meta={meta} minutes={minutes} />
          <span className="inline-flex items-center text-sm font-semibold text-primary-600 dark:text-primary-400">
            Read
            <ArrowRight aria-hidden className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-1" />
          </span>
        </div>
      </div>
    </article>
  );
}
