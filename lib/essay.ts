import { readFileSync } from "node:fs";
import path from "node:path";
import { Marked } from "marked";

// Runs at build time only (server component in a static export): no markdown code ships to the browser.
const marked = new Marked({ gfm: true });

// A code block whose longest line is over this many characters can overflow the reading column.
const CODE_SCROLL_COLUMNS = 64;

export type TocEntry = { id: string; label: string };

// Link and image targets an essay may use: https:, mailto:, an in-page #anchor or a site path.
// "//host" is protocol-relative (another site), so a leading "/" only counts when no "/" or "\" follows.
const isSafeHref = (href: unknown): boolean =>
  typeof href === "string" && /^(https:|mailto:|#|\/(?![\/\\]))/i.test(href.trim());

// marked escapes heading text; undo the five entities it emits so the label reads as plain text.
const decodeEntities = (s: string) =>
  s.replace(/&(amp|lt|gt|quot|#39);/g, (_m, e: string) => ({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" })[e] ?? "");

/** Reads an essay and returns its body HTML plus a table of contents built from its h2 headings. */
export function loadEssay(slug: string): { html: string; toc: TocEntry[] } {
  const toc: TocEntry[] = [];
  const html = renderEssay(slug, toc);
  return { html, toc };
}

/** Body HTML only (kept for callers that do not need the table of contents). */
export function loadEssayHtml(slug: string): string {
  return renderEssay(slug, []);
}

/**
 * Reads content/writing/<slug>.md and returns the article body as HTML.
 * The file's own title block (the H1, conference lines and read time, up to the first "---")
 * is dropped because the page renders it from content/site.ts.
 * Every h2 gets a stable id derived from its text, and is pushed onto `toc` in document order.
 */
function renderEssay(slug: string, toc: TocEntry[]): string {
  const file = path.join(process.cwd(), "content", "writing", `${slug}.md`);
  const src = readFileSync(file, "utf8").replace(/\r\n/g, "\n");
  const lines = src.split("\n");
  const firstRule = lines.findIndex((l) => l.trim() === "---");
  const body = firstRule === -1 ? src : lines.slice(firstRule + 1).join("\n");

  const tokens = marked.lexer(body);

  // Essays are plain markdown. Raw HTML would go straight into the page unescaped, so it fails the build,
  // and so does any link or image whose target is not on the allowlist (javascript:, data:, http:, //host).
  // walkTokens visits blocks in document order, so codeWide[i] describes the i-th <pre> in the output.
  const codeWide: boolean[] = [];
  marked.walkTokens(tokens, (token) => {
    if (token.type === "html") {
      const snippet = token.raw.trim().replace(/\s+/g, " ").slice(0, 80);
      throw new Error(`content/writing/${slug}.md contains raw HTML, which essays do not allow: ${snippet}`);
    }
    if ((token.type === "link" || token.type === "image") && !isSafeHref(token.href)) {
      throw new Error(`content/writing/${slug}.md has ${token.type === "image" ? "an image" : "a link"} to a disallowed URL: ${String(token.href).slice(0, 80)}`);
    }
    if (token.type === "code") {
      codeWide.push(Math.max(0, ...token.text.split("\n").map((l: string) => l.length)) > CODE_SCROLL_COLUMNS);
    }
  });

  const html = marked.parser(tokens);

  // Wide tables and code blocks scroll inside their own box instead of pushing the page sideways on
  // phones. Each scrolling box is a focusable, named region so keyboard users can scroll it. A table is
  // named after the nearest heading above it and code regions are numbered, so every region name is
  // unique. Code blocks short enough not to overflow stay plain <pre> elements, out of the tab order.
  const used = new Map<string, number>();
  const unique = (name: string) => {
    const n = (used.get(name) ?? 0) + 1;
    used.set(name, n);
    return n === 1 ? name : `${name} ${n}`;
  };
  const ids = new Set<string>();
  let heading = "";
  let pre = 0;
  let code = 0;
  return html
    .replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>|<table>|<pre>/g, (match, level: string | undefined, inner: string | undefined) => {
      if (inner !== undefined) {
        // marked has already escaped the text, so it is safe inside a double-quoted attribute.
        heading = inner.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
        if (level !== "2") return match;
        const label = decodeEntities(heading);
        const base =
          label
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "") || "section";
        let id = base;
        for (let n = 2; ids.has(id); n++) id = `${base}-${n}`;
        ids.add(id);
        toc.push({ id, label });
        return `<h2 id="${id}">${inner}</h2>`;
      }
      if (match === "<pre>") {
        if (!codeWide[pre++]) return match;
        return `<pre tabindex="0" role="region" aria-label="Code example ${++code}">`;
      }
      const name = unique(heading ? `Table: ${heading}` : "Data table");
      return `<div class="table-scroll" role="region" aria-label="${name}" tabindex="0"><table>`;
    })
    .replace(/<\/table>/g, "</table></div>");
}
