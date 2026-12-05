import type { ReactNode } from "react";
import Image from "next/image";
import NextLink from "next/link";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowUpRight } from "lucide-react";
import { imageSize, slugify } from "@/lib/blog";

/**
 * Article body renderer for blog posts (server component).
 *
 * Raw HTML in the Markdown is never rendered (react-markdown's default), and
 * only http(s), relative and in-page links become anchors.
 */

function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (node && typeof node === "object" && "props" in node) {
    return textOf((node as { props: { children?: ReactNode } }).props.children);
  }
  return "";
}

function isExternal(href: string) {
  return /^https?:\/\//.test(href) && !/^https?:\/\/(www\.)?zen\.land(\/|$)/.test(href);
}

const components: Components = {
  h2: ({ children }) => {
    const id = slugify(textOf(children));
    return (
      <h2
        id={id}
        className="group font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)] mt-16 mb-5 scroll-mt-24 first:mt-0"
      >
        <a href={`#${id}`} className="no-underline">
          {children}
          <span aria-hidden className="ml-2 text-primary-500 opacity-0 transition-opacity group-hover:opacity-100">
            #
          </span>
        </a>
      </h2>
    );
  },
  h3: ({ children }) => (
    <h3 className="font-heading text-xl font-semibold tracking-tight text-[var(--text-primary)] mt-10 mb-3">
      {children}
    </h3>
  ),
  h4: ({ children }) => (
    <h4 className="text-lg font-semibold text-[var(--text-primary)] mt-8 mb-2">{children}</h4>
  ),

  p: ({ node, children }) => {
    // An image on its own line becomes a block figure (a <figure> may not sit inside <p>).
    const only = node?.children.length === 1 ? node.children[0] : undefined;
    if (only && only.type === "element" && only.tagName === "img") {
      return <>{children}</>;
    }
    return <p className="text-[17px] leading-[1.8] text-[var(--text-secondary)] mb-6">{children}</p>;
  },

  strong: ({ children }) => (
    <strong className="font-semibold text-[var(--text-primary)]">{children}</strong>
  ),

  a: ({ href, children }) => {
    const cls =
      "font-medium text-primary-600 dark:text-primary-400 underline decoration-primary-500/30 underline-offset-4 transition-colors hover:decoration-primary-500";
    if (!href) return <>{children}</>;
    if (href.startsWith("/") || href.startsWith("#")) {
      return (
        <NextLink href={href} className={cls}>
          {children}
        </NextLink>
      );
    }
    if (!/^https?:\/\//.test(href)) return <>{children}</>;
    return (
      <a
        href={href}
        className={cls}
        {...(isExternal(href) ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        {children}
        {isExternal(href) && <ArrowUpRight aria-hidden className="inline w-3.5 h-3.5 ml-0.5 -mt-0.5" />}
      </a>
    );
  },

  ul: ({ children }) => (
    <ul className="mb-6 space-y-2.5 pl-1 text-[17px] leading-[1.75] text-[var(--text-secondary)] [&_ul]:mt-2.5 [&_ul]:mb-0">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="mb-6 space-y-2.5 pl-6 list-decimal marker:font-semibold marker:text-primary-500 text-[17px] leading-[1.75] text-[var(--text-secondary)]">
      {children}
    </ol>
  ),
  // Bullets of unordered lists are drawn with ::before so they take the brand color.
  li: ({ children }) => (
    <li className="relative pl-1 [ul>&]:pl-6 [ul>&]:before:absolute [ul>&]:before:left-1 [ul>&]:before:top-[0.72em] [ul>&]:before:h-1.5 [ul>&]:before:w-1.5 [ul>&]:before:rounded-full [ul>&]:before:bg-primary-500">
      {children}
    </li>
  ),

  blockquote: ({ children }) => (
    <aside className="my-8 rounded-2xl border border-primary-500/20 bg-primary-500/[0.06] px-6 py-5 [&_p]:mb-0 [&_p]:text-[var(--text-primary)] [&_p+p]:mt-3">
      {children}
    </aside>
  ),

  table: ({ children }) => (
    <div className="my-8 overflow-x-auto rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-primary)]">
      <table className="w-full min-w-[560px] border-collapse text-left text-[15px]">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead className="bg-[var(--bg-tertiary)]">{children}</thead>,
  th: ({ children }) => (
    <th className="px-4 py-3 font-semibold text-[var(--text-primary)] whitespace-nowrap">{children}</th>
  ),
  tr: ({ children }) => (
    <tr className="border-b border-[var(--border-primary)] last:border-0 even:bg-[var(--bg-secondary)]">{children}</tr>
  ),
  td: ({ children }) => <td className="px-4 py-3 align-top text-[var(--text-secondary)]">{children}</td>,

  img: ({ src, alt }) => {
    if (typeof src !== "string" || !src.startsWith("/images/blog/")) return null;
    const [width, height] = imageSize(src);
    return (
      <figure className="my-10">
        <div className="overflow-hidden rounded-2xl border border-[var(--border-primary)] bg-white shadow-sm">
          <Image
            src={src}
            alt={alt ?? ""}
            width={width}
            height={height}
            sizes="(min-width: 1024px) 720px, 100vw"
            className="h-auto w-full"
          />
        </div>
      </figure>
    );
  },

  hr: () => <hr className="my-12 border-[var(--border-primary)]" />,
  code: ({ children }) => (
    <code className="rounded bg-[var(--bg-tertiary)] px-1.5 py-0.5 text-[0.9em] text-[var(--text-primary)]">
      {children}
    </code>
  ),
};

export function ArticleMarkdown({ content }: { content: string }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
      {content}
    </ReactMarkdown>
  );
}
