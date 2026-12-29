"use client";

import Link from "next/link";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useState } from "react";
import { type Role, type Track, timeline, tracks } from "@/content/site";

// Experience as a year timeline (top) and a list of roles and projects (below).
// The list is the real content: every row title and date is in the HTML. Details open on request
// (all open by default on the Experience page, the current job on the home page). The bars are a visual summary for sighted users,
// so they are hidden from screen readers.
// Filters and "Expand all" only change what the visitor asked for; nothing waits on scroll.

const FIRST = 2022;

const idFor = (r: Role) => `role-${r.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

const initiallyOpen = (which: boolean | "current-role") =>
  which === "current-role" ? timeline.filter((r) => r.kind === "Role" && r.end === null) : which ? timeline : [];

export default function ExperienceTimeline({
  today,
  defaultOpen = false,
  headingLevel = 3,
}: {
  /** Fractional year, computed once at build time by the page so server and browser agree. */
  today: number;
  /** true opens every row; "current-role" opens only the job held now. */
  defaultOpen?: boolean | "current-role";
  headingLevel?: 2 | 3;
}) {
  const H = headingLevel === 2 ? "h2" : "h3";
  const LAST = Math.max(Math.ceil(today), ...timeline.map((r) => (r.end ?? 0) + 1));
  const span = LAST - FIRST;
  const pos = (r: Role) => {
    const to = r.end === null ? today : r.end + 1;
    return { left: ((r.start - FIRST) / span) * 100, width: ((to - r.start) / span) * 100 };
  };
  const [filter, setFilter] = useState<Track | "All">("All");
  const [open, setOpen] = useState<Set<string>>(() => new Set(initiallyOpen(defaultOpen).map(idFor)));

  // Announce "Showing all" only after the reader has used a filter, not on first load.
  const [filtered, setFiltered] = useState(false);
  const pick = (t: Track | "All") => {
    setFilter(t);
    setFiltered(true);
  };

  const shown = timeline.filter((r) => filter === "All" || r.tracks.includes(filter));
  const allOpen = shown.every((r) => open.has(idFor(r)));

  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const openFromBar = (r: Role) => {
    const id = idFor(r);
    if (!shown.includes(r)) pick("All");
    setOpen((prev) => new Set(prev).add(id));
    // Bring the whole opened row into view, with its heading near the top.
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "start" }));
  };

  const count = (t: Track | "All") => (t === "All" ? timeline.length : timeline.filter((r) => r.tracks.includes(t)).length);

  return (
    <MotionConfig reducedMotion="user">
      <div className="tl">
        <div className="tl-chart" aria-hidden="true">
          <div className="tl-axis">
            {Array.from({ length: span }, (_, i) => (
              <span key={i} style={{ left: `${(i / span) * 100}%` }}>
                {FIRST + i}
              </span>
            ))}
            <span className="tl-today" style={{ left: `${((today - FIRST) / span) * 100}%` }}>
              today
            </span>
          </div>
          <ul className="tl-rows">
            {timeline.map((r, i) => {
              const p = pos(r);
              const dim = !shown.includes(r);
              return (
                <li key={r.title} className={dim ? "dim" : undefined}>
                  <span className="tl-name" onClick={() => openFromBar(r)}>
                    {r.title}
                  </span>
                  <span className="tl-track">
                    <span
                      className={`tl-bar${r.end === null ? " active" : ""}${r.kind === "Project" ? " project" : ""}`}
                      style={{ left: `${p.left}%`, width: `${p.width}%`, animationDelay: `${i * 60}ms` }}
                      onClick={() => openFromBar(r)}
                    />
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="tl-key">
            <span>
              <span className="key role" /> Red Hat role
            </span>
            <span>
              <span className="key project" /> Project
            </span>
            <span>
              <span className="key active" /> Current role
            </span>
            {timeline.some((r) => r.kind === "Project" && r.end === null) && (
              <span>
                <span className="key project-active" /> Current project
              </span>
            )}
          </p>
        </div>

        <div className="tl-controls">
          <div className="chips" role="group" aria-label="Filter by area">
            {(["All", ...tracks] as const).map((t) => (
              <button key={t} type="button" className="chip" aria-pressed={filter === t} onClick={() => pick(t)}>
                {t} <span className="chip-count">{count(t)}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            className="link-btn"
            onClick={() =>
              setOpen((prev) => {
                const next = new Set(prev);
                shown.forEach((r) => (allOpen ? next.delete(idFor(r)) : next.add(idFor(r))));
                return next;
              })
            }
          >
            {allOpen ? "Collapse all" : "Expand all"}
          </button>
        </div>
        <p className="sr-only" aria-live="polite">
          {filter === "All"
            ? filtered
              ? `Showing all ${timeline.length}`
              : ""
            : `Showing ${shown.length} of ${timeline.length}: ${filter}`}
        </p>

        <ul className="tl-list">
          <AnimatePresence initial={false} mode="popLayout">
            {shown.map((r) => {
              const id = idFor(r);
              const isOpen = open.has(id);
              return (
                <motion.li
                  key={r.title}
                  id={id}
                  layout="position"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="tl-item"
                >
                  <H className="tl-heading">
                    <button
                      type="button"
                      className="tl-toggle"
                      aria-expanded={isOpen}
                      aria-controls={`${id}-panel`}
                      onClick={() => toggle(id)}
                    >
                      <span className="tl-dates">{r.dates}</span>
                      <span className="tl-title">
                        {r.title}
                        <span className="tl-org">{r.org}</span>
                      </span>
                      <span className="badge-slot">{r.end === null && <span className="badge">Current</span>}</span>
                      <span className="tl-chev" aria-hidden="true" />
                    </button>
                  </H>
                  <div id={`${id}-panel`} className="tl-panel" hidden={!isOpen}>
                    <ul>
                      {r.bullets.map((b, n) => (
                        <li key={n}>{b}</li>
                      ))}
                    </ul>
                    {r.href &&
                      (r.href.startsWith("/") ? (
                        <Link href={r.href} prefetch={false}>
                          Read the case study
                          <span className="sr-only">: {r.title}</span>
                        </Link>
                      ) : (
                        <a href={r.href}>
                          View the repo<span className="sr-only">: {r.title}</span>
                        </a>
                      ))}
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      </div>
    </MotionConfig>
  );
}
