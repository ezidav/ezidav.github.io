import Link from "next/link";
import MainNav from "@/components/MainNav";
import { site } from "@/content/site";
import { hasResume, resumeHref, resumeLabel } from "@/lib/resume";


export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="wrap">
        <Link className="brand" href="/">
          {site.name}
        </Link>
        <MainNav resume={hasResume ? { href: resumeHref, label: resumeLabel } : null} />
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <span>
          {site.name} · {site.location}
        </span>
        <span>
          <a href={`mailto:${site.email}`}>{site.email}</a> · <a href={site.linkedin}>LinkedIn</a> ·{" "}
          <a href={site.github}>GitHub</a>
          {hasResume && (
            <>
              {" "}
              · <a href={resumeHref}>{resumeLabel}</a>
            </>
          )}
        </span>
      </div>
    </footer>
  );
}
