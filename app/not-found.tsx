import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/content/site";
import { hasResume, resumeHref, resumeLabel } from "@/lib/resume";

// No canonical or share URL: a missing page should not point search engines or previews at the home page.
export const metadata: Metadata = {
  title: "Page not found",
  alternates: { canonical: null },
  openGraph: null,
};

export default function NotFound() {
  return (
    <div className="wrap not-found">
      <p className="eyebrow">404</p>
      <h1>This page doesn&rsquo;t exist.</h1>
      <p className="lede">The link may be old or mistyped. These will get you where you were going:</p>
      <ul className="nf-links">
        <li>
          <Link href="/#work">Selected work</Link>
        </li>
        <li>
          <Link href="/experience/">Experience</Link>
        </li>
        {hasResume && (
          <li>
            <a href={resumeHref}>{resumeLabel}</a>
          </li>
        )}
        <li>
          <a href={`mailto:${site.email}`}>Email {site.email}</a>
        </li>
      </ul>
      <p>
        <Link className="btn primary" href="/">
          Go to the home page
        </Link>
      </p>
    </div>
  );
}
