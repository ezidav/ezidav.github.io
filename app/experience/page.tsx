import type { Metadata } from "next";
import { pageMeta } from "@/lib/meta";
import Link from "next/link";
import ExperienceTimeline from "@/components/ExperienceTimeline";
import { hasResume, resumeHref, resumeLabel } from "@/lib/resume";

import { builtToday } from "@/lib/today";

const today = builtToday();


export const metadata: Metadata = pageMeta("/experience/", "Experience", "David Ogbonnaya's roles at Red Hat and his projects: business systems analysis, automation, analytics, AI measurement and open source.");

export default function Experience() {
  return (
    <div className="wrap">
      <header className="case-head">
        <p className="eyebrow">Experience</p>
        <h1>Roles and projects, 2022 to present</h1>
        <p className="lede">
          My Red Hat roles, plus the open source and small business sites I build outside work. Filter by area, or collapse rows
          to scan.
        </p>
      </header>
      <ExperienceTimeline defaultOpen headingLevel={2} today={today} />
      <nav className="btns page-end" aria-label="More">
        {hasResume && (
          <a className="btn" href={resumeHref}>
            {resumeLabel}
          </a>
        )}
        <Link className="btn" href="/#work">
          Selected work
        </Link>
      </nav>
    </div>
  );
}
