import fs from "node:fs";
import path from "node:path";

/**
 * Blog content (zen.land/blog).
 *
 * Posts are Markdown files in `content/blog/<slug>.md`, rendered at build time
 * (no raw HTML, no MDX code execution). The registry below holds the metadata.
 * The slugs and dates match the old WordPress blog, so every old URL still works.
 *
 * Conventions inside a post:
 * - `## Frequently Asked Questions` followed by `### question` blocks becomes the
 *   FAQ accordion and the FAQPage JSON-LD (one source, so they never drift apart).
 * - A line `<!-- cta -->` marks where the product box is shown.
 */

export type BlogCategory = "Guides" | "Security";

export interface BlogPostMeta {
  slug: string;
  title: string;
  /** Meta description, also used as the lead paragraph and card excerpt. */
  description: string;
  category: BlogCategory;
  /** ISO dates (UTC). */
  publishedAt: string;
  updatedAt: string;
  cover: { src: string; alt: string };
  /** 1200x630 JPEG for OpenGraph/Twitter cards. */
  ogImage: string;
}

export const BLOG_POSTS: BlogPostMeta[] = [
  {
    slug: "ethereum-escrow-services",
    title: "Ethereum Escrow Services: Why Stablecoins Are the Future",
    description:
      "Explore Ethereum escrow services and why USDT/USDC stablecoins offer the best experience for secure Web3 transactions. Compare options and learn what to look for.",
    category: "Guides",
    publishedAt: "2026-04-07T13:17:44Z",
    updatedAt: "2026-04-07T13:17:47Z",
    cover: {
      src: "/images/blog/ethereum-escrow-services.webp",
      alt: "Ethereum escrow with USDT and USDC stablecoins",
    },
    ogImage: "/images/blog/og/ethereum-escrow-services.jpg",
  },
  {
    slug: "smart-contract-escrow-security",
    title: "Smart Contract Escrow: How Blockchain Security Protects Your Funds",
    description:
      "Discover how smart contract escrow platforms protect your funds through code-based security, dispute resolution mechanisms, and payment verification. No trust required.",
    category: "Security",
    publishedAt: "2026-03-04T14:03:57Z",
    updatedAt: "2026-04-07T13:38:48Z",
    cover: {
      src: "/images/blog/smart-contract-escrow-security.webp",
      alt: "Smart contract escrow security layers protecting locked funds",
    },
    ogImage: "/images/blog/og/smart-contract-escrow-security.jpg",
  },
  {
    slug: "what-is-crypto-escrow",
    title: "What is Crypto Escrow? The Complete Guide for 2026",
    description:
      "Learn what crypto escrow is, how it works, and why it's essential for safe Web3 transactions. Complete guide covering smart contracts, dispute resolution, and real use cases.",
    category: "Guides",
    publishedAt: "2026-02-17T16:37:18Z",
    updatedAt: "2026-10-13T06:58:10Z",
    cover: {
      src: "/images/blog/what-is-crypto-escrow.webp",
      alt: "Buyer and seller facing each other across a glowing escrow lock",
    },
    ogImage: "/images/blog/og/what-is-crypto-escrow.jpg",
  },
];

/** Pixel sizes of the images in public/images/blog, so pages reserve space and don't shift. */
export const BLOG_IMAGE_SIZES: Record<string, [number, number]> = {
  "crypto-escrow-lifecycle.webp": [1280, 853],
  "crypto-escrow-risk-layers.webp": [1264, 848],
  "custodial-vs-noncustodial-escrow.webp": [1264, 848],
  "escrow-evaluation-checklist.webp": [1280, 714],
  "escrow-types-comparison.webp": [1280, 853],
  "ethereum-escrow-ecosystem.webp": [1408, 768],
  "ethereum-escrow-services.webp": [1424, 752],
  "payment-protection-timeline.webp": [1264, 848],
  "settlement-options.webp": [1024, 572],
  "smart-contract-escrow-security.webp": [1408, 768],
  "smart-contract-safety-checklist.webp": [1408, 768],
  "smart-contract-security-layers.webp": [1264, 848],
  "stablecoin-vs-volatile-escrow.webp": [1408, 768],
  "staked-agent-dispute-resolution.webp": [1264, 848],
  "traditional-escrow-flow.webp": [1280, 853],
  "verify-smart-contract-checklist.webp": [1392, 768],
  "what-is-crypto-escrow.webp": [1280, 720],
  "zenland-escrow-flow.webp": [1600, 388],
};

export function imageSize(src: string): [number, number] {
  return BLOG_IMAGE_SIZES[src.split("/").pop() ?? ""] ?? [1280, 720];
}

export interface TocItem {
  id: string;
  text: string;
}

export interface FaqItem {
  question: string;
  /** Markdown answer, rendered on the page. */
  answer: string;
  /** Plain-text answer for the FAQPage JSON-LD. */
  answerText: string;
}

export interface BlogPost {
  meta: BlogPostMeta;
  /** Markdown before the FAQ, split at each `<!-- cta -->` marker. */
  body: string[];
  faq: FaqItem[];
  /** Markdown after the FAQ (usually the conclusion). */
  outro: string;
  toc: TocItem[];
  readingMinutes: number;
}

const CONTENT_DIR = path.join(process.cwd(), "content", "blog");
const FAQ_HEADING = "## Frequently Asked Questions";
export const FAQ_ID = "faq";

/** Heading text → anchor id. Used for both the TOC and the rendered headings. */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/&amp;/g, "and")
    .replace(/[`*_~[\]()]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

/** Strip inline Markdown for plain-text uses (JSON-LD, TOC labels). */
export function stripMarkdown(md: string): string {
  return md
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/(\*\*|__|\*|_|`)/g, "")
    .replace(/^\s*(?:[-*+]|\d+\.)\s+/gm, "")
    .replace(/^>\s?/gm, "")
    .replace(/\\([\\`*_[\]<>|#.+-])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function h2Items(md: string): TocItem[] {
  return [...md.matchAll(/^## (.+)$/gm)].map((m) => {
    const text = stripMarkdown(m[1]);
    return { id: slugify(text), text };
  });
}

export function getPostMeta(slug: string): BlogPostMeta | undefined {
  return BLOG_POSTS.find((p) => p.slug === slug);
}

export function getPost(slug: string): BlogPost | undefined {
  const meta = getPostMeta(slug);
  if (!meta) return undefined;

  const source = fs.readFileSync(path.join(CONTENT_DIR, `${slug}.md`), "utf8").replace(/\r\n/g, "\n");

  let before = source;
  let faqBlock = "";
  let outro = "";
  const faqStart = source.indexOf(`\n${FAQ_HEADING}\n`);
  if (faqStart !== -1) {
    before = source.slice(0, faqStart);
    const rest = source.slice(faqStart + FAQ_HEADING.length + 2);
    const next = rest.search(/^## /m);
    faqBlock = next === -1 ? rest : rest.slice(0, next);
    outro = next === -1 ? "" : rest.slice(next);
  }

  const faq: FaqItem[] = faqBlock
    .split(/^### /m)
    .slice(1)
    .map((chunk) => {
      const [first, ...lines] = chunk.split("\n");
      const answer = lines.join("\n").trim();
      return { question: stripMarkdown(first), answer, answerText: stripMarkdown(answer) };
    })
    .filter((item) => item.question && item.answer);

  const toc = [
    ...h2Items(before),
    ...(faq.length ? [{ id: FAQ_ID, text: "FAQ" }] : []),
    ...h2Items(outro),
  ];

  const words = stripMarkdown(source).split(" ").length;

  return {
    meta,
    body: before.split(/^<!-- cta -->$/m).map((part) => part.trim()).filter(Boolean),
    faq,
    outro: outro.trim(),
    toc,
    readingMinutes: Math.max(1, Math.round(words / 230)),
  };
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}
