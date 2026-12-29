import type { ReactNode } from "react";
import Link from "next/link";
import { projects } from "@/content/site";

// One template for every case study. Sections always appear in this order and are left out
// when a page has no content for them:
// Problem / What I built / (extra sections) / How it was checked / What I'd improve next / Links.

type CaseLink = { label: string; href: string };
type ExtraSection = { heading: string; body: ReactNode };

type Props = {
  slug: string;
  eyebrow: string;
  title: string;
  lede: ReactNode;
  facts: { term: string; detail: ReactNode }[];
  /** Two or three short points shown before the picture, for readers who stop there. */
  brief?: { term: string; detail: ReactNode }[];
  media?: ReactNode;
  problem?: ReactNode;
  built?: ReactNode;
  extra?: ExtraSection[];
  checked?: ReactNode;
  improve?: ReactNode;
  links: CaseLink[];
  linksNote?: ReactNode;
};

function SmartLink({ href, children }: { href: string; children: ReactNode }) {
  return href.startsWith("/") ? <Link href={href} prefetch={false}>{children}</Link> : <a href={href}>{children}</a>;
}

export default function CaseStudy(props: Props) {
  const { slug, eyebrow, title, lede, facts, brief, media, problem, built, extra = [], checked, improve, links, linksNote } =
    props;
  const i = projects.findIndex((p) => p.slug === slug);
  const next = projects[(i + 1) % projects.length];

  return (
    <div className="wrap">
      <header className="case-head">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="lede">{lede}</p>
        <dl className="facts">
          {facts.map((f) => (
            <div key={f.term}>
              <dt>{f.term}</dt>
              <dd>{f.detail}</dd>
            </div>
          ))}
        </dl>
      </header>

      {brief && (
        <section className="brief" aria-labelledby="cs-brief">
          <h2 id="cs-brief">In brief</h2>
          <dl>
            {brief.map((b) => (
              <div key={b.term}>
                <dt>{b.term}</dt>
                <dd>{b.detail}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {media}

      <div className="prose">
        {problem && (
          <section aria-labelledby="cs-problem">
            <h2 id="cs-problem">Problem</h2>
            {problem}
          </section>
        )}
        {built && (
          <section aria-labelledby="cs-built">
            <h2 id="cs-built">What I built</h2>
            {built}
          </section>
        )}
        {extra.map((s, n) => (
          <section key={s.heading} aria-labelledby={`cs-extra-${n}`}>
            <h2 id={`cs-extra-${n}`}>{s.heading}</h2>
            {s.body}
          </section>
        ))}
        {checked && (
          <section aria-labelledby="cs-checked">
            <h2 id="cs-checked">How it was checked</h2>
            {checked}
          </section>
        )}
        {improve && (
          <section aria-labelledby="cs-improve">
            <h2 id="cs-improve">What I&apos;d improve next</h2>
            {improve}
          </section>
        )}
        <section aria-labelledby="cs-links">
          <h2 id="cs-links">Links</h2>
          <ul className="case-links">
            {links.map((l) => (
              <li key={l.href}>
                <SmartLink href={l.href}>{l.label}</SmartLink>
              </li>
            ))}
          </ul>
          {linksNote}
        </section>

        <Link className="back" href="/#work">
          Back to all work
        </Link>
      </div>

      {next && next.slug !== slug && (
        <nav className="next-case" aria-label="Next case study">
          <Link href={`/work/${next.slug}/`} prefetch={false}>
            <span className="next-label">Next case study</span>
            <span className="next-title">
              {next.title} <span aria-hidden="true">→</span>
            </span>
          </Link>
        </nav>
      )}
    </div>
  );
}
