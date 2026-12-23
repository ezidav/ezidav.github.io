import type { Metadata } from "next";
import { pageMeta } from "@/lib/meta";
import Link from "next/link";
import { writing } from "@/content/site";
import { loadEssay } from "@/lib/essay";
import "./essay-extras.css";

const essay = writing.find((w) => w.slug === "all-things-ai-2026")!;

export const metadata: Metadata = pageMeta(`/writing/${essay.slug}/`, essay.title, essay.description, "article");

// Drawn only from points the essay itself makes. The essay's closing list ("What I'm taking forward") keeps
// only points not made here, so edit the two together.
const takeaways = [
  "Most teams already have AI champions: the people teammates go to when they are stuck. The next step is to support them on purpose.",
  "Decide governance boundaries before agentic tools touch real systems.",
  "If AI writes part of your Python, add type hints and rerun a type checker every time the AI changes something.",
  "People and process move slower than models, and that is usually where tooling succeeds or fails.",
];

// Decorative byline dot: hidden from screen readers, which get the spaces around it as word breaks.
const Sep = () => (
  <span className="sep" aria-hidden="true">
    ·
  </span>
);

export default function AllThingsAi2026() {
  const { html, toc } = loadEssay(essay.slug);
  return (
    <div className="wrap">
      <article className="essay">
        <header className="essay-head">
          <p className="eyebrow">Writing</p>
          <h1>{essay.title}</h1>
          <p className="essay-meta">
            <a href={essay.sourceUrl}>{essay.conference}</a> <Sep /> {essay.place} <Sep /> {essay.dates} <Sep />{" "}
            {essay.readTime}
          </p>
        </header>
        <aside className="essay-takeaways" aria-labelledby="takeaways-title">
          <h2 id="takeaways-title">What I&apos;m taking back to work</h2>
          <ul>
            {takeaways.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </aside>
        <nav className="essay-toc" aria-label="On this page">
          <p className="essay-toc-title" aria-hidden="true">
            On this page
          </p>
          <ol>
            {toc.map((h) => (
              <li key={h.id}>
                <a href={`#${h.id}`}>{h.label}</a>
              </li>
            ))}
          </ol>
        </nav>
        {/* Static HTML generated at build time from content/writing/all-things-ai-2026.md (trusted, repo-owned). */}
        <div className="prose essay-body" dangerouslySetInnerHTML={{ __html: html }} />
        <Link className="back" href="/#writing">
          Back to home
        </Link>
      </article>
    </div>
  );
}
