"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import dynamic from "next/dynamic";
import { MotionConfig, animate, motion, stagger } from "motion/react";
import type data from "@/content/demo/northwind.json";
import { BarList, JUMPED, LineChart, RAMP_STEPS, Sparkline, StackedColumns, StatTile, TableView, fmt, inkFor, pct, pctOf, rampFor, useOverflows, useReveal } from "./charts";

const PILL = { type: "spring", bounce: 0.24, visualDuration: 0.38 } as const;
const EASE_OUT = [0.22, 1, 0.36, 1] as const;
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// The 3D view of the Gaps heatmap is its own chunk (with its own CSS), fetched only when the reader asks
// for it (or points at the 3D button), so the page loads exactly as before. The placeholder keeps the
// panel's height while it loads.
const loadHeat3D = () => import("./Heat3D");
const Heat3D = dynamic(loadHeat3D, { ssr: false, loading: () => <div className="h3d-loading" aria-hidden="true" /> });

type Data = typeof data;
type Scope = keyof Data["scopes"];

const VIEWS = [
  ["summary", "Summary"],
  ["who", "Who"],
  ["what", "What"],
  ["where", "Where"],
  ["gaps", "Gaps"],
  ["friction", "Friction"],
  ["notes", "Data notes"],
] as const;

function Synthetic() {
  return <span className="synthetic">Synthetic demo data</span>;
}

function ViewHead({ id, title, question }: { id: string; title: string; question: string }) {
  return (
    <header className="view-head">
      <div>
        <h2 id={`${id}-title`}>{title}</h2>
        <p className="question">{question}</p>
      </div>
      <Synthetic />
    </header>
  );
}

export default function Dashboard({ data }: { data: Data }) {
  const scopes = Object.keys(data.scopes) as Scope[];
  const [scope, setScope] = useState<Scope>(scopes[0]);
  const [tip, setTip] = useState<{ value: string; label: string; x: number; y: number } | null>(null);
  // Gaps heatmap: flat (the table, always the first render) or the optional 3D view.
  const [heatMode, setHeatMode] = useState<"flat" | "3d">("flat");
  const rootRef = useRef<HTMLDivElement>(null);
  const d = data.scopes[scope];
  const weekLabels = data.weeks.map((_, i) => `W${i + 1}`);
  const day = (iso: string, year = false) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: year ? "numeric" : undefined, timeZone: "UTC" });
  const weekName = (i: number) => `Week ${i + 1} (from ${new Date(data.weeks[i] + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })})`;

  const tipRef = useRef<HTMLDivElement>(null);
  const heatTableRef = useReveal<HTMLTableElement>();
  const queryTableRef = useReveal<HTMLTableElement>();
  const [queryScrollRef, queryOverflows] = useOverflows<HTMLDivElement>();
  const [compareScrollRef, compareOverflows] = useOverflows<HTMLDivElement>();

  // Region switch: the numbers change in place (bars and lines ease to their new values), and each
  // view dips and returns so the swap of text reads as one crossfade. Skipped on first render and
  // under reduced motion.
  const firstScope = useRef(true);
  useEffect(() => {
    if (firstScope.current) {
      firstScope.current = false;
      return;
    }
    const root = rootRef.current;
    if (!root || reduced()) return;
    const runs = [
      animate(root.querySelectorAll(".view"), { opacity: [0.55, 1] }, { duration: 0.45, ease: "easeOut", delay: stagger(0.03) }),
      // A light sweep across the KPI tiles marks that their numbers changed.
      animate(root.querySelectorAll(".stat-sheen"), { transform: ["translateX(-100%)", "translateX(100%)"] }, { duration: 0.9, ease: EASE_OUT, delay: stagger(0.07) }),
    ];
    // Heatmap: the new values ripple across the grid diagonally, from the top-left cell. Only once its own
    // entrance is over (or it never needed one), so the two never touch the same cells at once.
    const table = root.querySelector<HTMLElement>(".heat");
    let cells: HTMLElement[] = [];
    if (table && (!table.dataset.reveal || table.dataset.reveal === "done")) {
      cells = [...table.querySelectorAll<HTMLElement>("td")];
      for (const td of cells) {
        const d = (Number(td.style.getPropertyValue("--r")) + Number(td.style.getPropertyValue("--c"))) * 0.028;
        runs.push(animate(td, { transform: ["scale(0.86)", "scale(1)"] }, { duration: 0.55, delay: d, ease: [0.3, 1.4, 0.55, 1] }));
      }
      const mine = runs.slice(2);
      Promise.all(mine.map((a) => a.finished)).then(() => requestAnimationFrame(() => cells.forEach((td) => (td.style.transform = ""))));
    }
    return () => {
      runs.forEach((c) => c.stop());
      cells.forEach((td) => (td.style.transform = ""));
    };
  }, [scope]);

  // Entrance extras, once, after mount: the KPI tiles get the same sweep a region change gives them, timed
  // to land as the CSS entrance (demo-fixes.css) settles. Nothing here hides anything.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || reduced()) return;
    const c = animate(root.querySelectorAll(".stat-sheen"), { transform: ["translateX(-100%)", "translateX(100%)"] }, { duration: 1.1, ease: EASE_OUT, delay: stagger(0.08, { startDelay: 0.75 }) });
    return () => c.stop();
  }, []);

  // Blocks of each view ease in as they are scrolled to. They stay visible while they wait off screen:
  // data-enter is only set as a block's top edge enters the viewport, and the entrance (demo-fixes.css)
  // starts from a faded state, never from nothing. Blocks on screen at mount, or jumped to, do not move.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || reduced() || typeof IntersectionObserver === "undefined") return;
    const blocks = [...root.querySelectorAll<HTMLElement>(".view > :not(.two-col), .view > .two-col > *")];
    const io = new IntersectionObserver((entries) => {
      let n = 0;
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const el = e.target as HTMLElement;
        io.unobserve(el);
        if (e.boundingClientRect.top < window.innerHeight * JUMPED) continue;
        el.style.setProperty("--enter-i", String(n++));
        el.dataset.enter = "in";
      }
    });
    blocks.filter((b) => b.getBoundingClientRect().top >= window.innerHeight).forEach((b) => io.observe(b));
    return () => io.disconnect();
  }, []);

  // The aurora behind the dashboard (a CSS loop) pauses while the stage is off screen.
  useEffect(() => {
    const stage = rootRef.current?.closest<HTMLElement>(".demo-stage");
    if (!stage || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) delete stage.dataset.offscreen;
      else stage.dataset.offscreen = "";
    });
    io.observe(stage);
    return () => io.disconnect();
  }, []);

  // KPI tiles: a soft spotlight follows a mouse pointer, and the tile tilts a few degrees toward it.
  // Purely decorative (the tiles are not interactive); CSS only applies it for a fine hover pointer and
  // without reduced motion. The tile's box is read once when the pointer enters it, not on every move.
  const tileBox = useRef<{ el: HTMLElement; r: DOMRect } | null>(null);
  const onTileMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const el = (e.target as Element).closest<HTMLElement>(".stat");
    if (!el) return;
    if (tileBox.current?.el !== el) tileBox.current = { el, r: el.getBoundingClientRect() };
    const { r } = tileBox.current;
    const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    el.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
    el.style.setProperty("--ry", `${((x - 0.5) * 7).toFixed(2)}deg`);
    el.style.setProperty("--rx", `${((0.5 - y) * 6).toFixed(2)}deg`);
  };
  const onTileOut = (e: React.PointerEvent) => {
    const el = (e.target as Element).closest<HTMLElement>(".stat");
    if (!el || el.contains(e.relatedTarget as Node | null)) return;
    if (tileBox.current?.el === el) tileBox.current = null;
    el.style.removeProperty("--rx");
    el.style.removeProperty("--ry");
  };

  // Sticky controls. On wide screens the bar sticks to the top of the viewport. Three things follow it:
  // - data-stuck squares off its top corners once it is pinned, so nothing peeks out above it;
  // - --bar-h on .dash carries its live height, which sets scroll-margin-top on every focusable element
  //   and view (demo-fixes.css), so Tab and the view links stop below the bar, not under it;
  // - a focus check scrolls a keyboard-focused element out from under the bar if a browser ignores
  //   scroll-margin when it moves focus (WCAG 2.4.11, focus not obscured).
  const barRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    const root = rootRef.current;
    const bar = barRef.current;
    const sentinel = sentinelRef.current;
    if (!root || !bar || !sentinel) return;
    const isSticky = () => getComputedStyle(bar).position === "sticky";
    const ro = new ResizeObserver(() => root.style.setProperty("--bar-h", `${Math.ceil(bar.getBoundingClientRect().height)}px`));
    ro.observe(bar);
    // The root reaches far below the viewport, so the sentinel only stops intersecting by passing the top
    // edge. A sentinel that starts below the fold (phone landscape) then still flips on a jump scroll.
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting && e.boundingClientRect.top < 0), { rootMargin: "0px 0px 100000px 0px" });
    io.observe(sentinel);
    const onFocus = (e: FocusEvent) => {
      const el = e.target as HTMLElement;
      if (!isSticky() || bar.contains(el) || !el.matches(":focus-visible")) return;
      // After the browser's own focus scroll has run.
      requestAnimationFrame(() => {
        const top = el.getBoundingClientRect().top;
        const clear = bar.getBoundingClientRect().bottom + 12;
        if (top < clear) window.scrollBy({ top: top - clear, behavior: "instant" });
      });
    };
    root.addEventListener("focusin", onFocus);
    return () => {
      ro.disconnect();
      io.disconnect();
      root.removeEventListener("focusin", onFocus);
    };
  }, []);

  // Which view is in the middle of the screen, for the sliding marker in the view links.
  const [active, setActive] = useState<string>(VIEWS[0][0]);
  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: "-40% 0px -55% 0px" },
    );
    root.querySelectorAll("section.view").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  // Gaps heatmap: on narrow screens the table scrolls sideways. Track whether it overflows and whether
  // more columns sit to the right, so a hint and a right-edge fade show only while there is more to see.
  const heatRef = useRef<HTMLDivElement>(null);
  const [heat, setHeat] = useState({ overflows: false, more: false });
  useEffect(() => {
    const el = heatRef.current;
    if (!el) return;
    const update = () => {
      const overflows = el.scrollWidth - el.clientWidth > 1;
      const more = overflows && el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
      setHeat((h) => (h.overflows === overflows && h.more === more ? h : { overflows, more }));
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, []);

  // One tooltip for the whole dashboard. Text is rendered by React (escaped), never as HTML.
  function show(el: Element | null) {
    // Moving the pointer onto the tooltip itself keeps it open (WCAG 1.4.13, hoverable).
    if (el?.closest(".tip")) return;
    const t = el?.closest("[data-tip-value]") as HTMLElement | null;
    if (!t || !rootRef.current) return setTip(null);
    // A mark can name a child to anchor the tooltip on (a 3D column anchors on its top face).
    const r = (t.querySelector("[data-tip-anchor]") ?? t).getBoundingClientRect();
    const root = rootRef.current.getBoundingClientRect();
    setTip({ value: t.dataset.tipValue ?? "", label: t.dataset.tipLabel ?? "", x: r.left + r.width / 2 - root.left, y: r.top - root.top });
  }

  // Escape closes the tooltip wherever focus is (a hover tooltip usually opens while focus sits on <body>,
  // outside this component), so the listeners go on the document, only while a tooltip is open.
  // A tap outside the dashboard also closes a tooltip that a tap opened.
  useEffect(() => {
    if (!tip) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTip(null);
    };
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setTip(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [tip]);

  // Keep the tooltip inside the dashboard so it never runs off a narrow screen.
  useLayoutEffect(() => {
    const el = tipRef.current;
    const root = rootRef.current;
    if (!tip || !el || !root) return;
    const half = el.offsetWidth / 2;
    const left = Math.min(Math.max(tip.x, half), root.clientWidth - half);
    el.style.left = `${left}px`;
  }, [tip]);

  const s = d.summary;
  const weeks = s.weeklyActive.length;
  const latest = s.weeklyActive[weeks - 1];
  const previous = s.weeklyActive[weeks - 2];
  const change = latest - previous;
  // Neutral wording for the week-on-week change: a single week moves for many reasons.
  const changeText = change === 0 ? `Same as last week (${fmt(previous)})` : `${change > 0 ? "Up" : "Down"} ${fmt(Math.abs(change))} from last week (${fmt(previous)})`;
  const regionRows = data.regionAdoption;
  const gapCount = d.gaps.reduce((n, g) => n + g.cells.filter((c) => c.gap).length, 0);
  const lowNRows = d.gaps.filter((g) => g.lowN);
  const roleN = (role: string, eligible: number) => `${role} (n=${fmt(eligible)})`;
  const f = d.friction;
  const { all, same, settled } = f.periods;
  const fixFrom = data.fixWeek + 1;
  const lastWeek = data.weeks.length;
  const change1 = (a: number, b: number) => `${b - a > 0 ? "+" : "−"}${Math.abs(b - a).toFixed(1)} pts`;
  const before = `Weeks 1–${data.fixWeek}`;
  const after = `Weeks ${fixFrom}–${lastWeek}`;
  const catalogViews = d.what.find((p) => p.page === "Catalog search")?.views ?? 0;
  const covered = f.queries.filter((q) => q.inFix).map((q) => `“${q.query}”`);
  const notCovered = f.queries.filter((q) => !q.inFix).map((q) => `“${q.query}”`);
  const list = (a: string[]) => (a.length > 1 ? `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}` : a.join(""));

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="dash"
        ref={rootRef}
        onPointerOver={(e) => {
          // Remember the input type: after a touch, taps pass through the tooltip (demo-fixes.css), so a long
          // tooltip never blocks the next mark; a mouse can still move onto it (WCAG 1.4.13).
          if (rootRef.current) rootRef.current.dataset.input = e.pointerType;
          show(e.target as Element);
        }}
        onPointerLeave={(e) => {
          // A tap fires pointerleave right after pointerup; keep the tapped tooltip until the next tap.
          if (e.pointerType !== "touch") setTip(null);
        }}
        // Focus only drives the tooltip when the focused element is itself a mark. A tap on a heat cell
        // focuses the scrollable heatmap region (tabIndex=0), and a later tap elsewhere blurs it; letting
        // those focus changes clear the tooltip made every first tap show nothing.
        onFocus={(e) => {
          if ((e.target as Element).matches("[data-tip-value]")) show(e.target as Element);
        }}
        onBlur={(e) => {
          if ((e.target as Element).matches("[data-tip-value]")) setTip(null);
        }}
      >
        <div className="dash-stick-sentinel" ref={sentinelRef} aria-hidden="true" />
        <div className="dash-controls" ref={barRef} data-stuck={stuck ? "" : undefined}>
          <div className="segmented" role="group" aria-label="Region">
            <span className="seg-label" aria-hidden="true">
              Region
            </span>
            {scopes.map((sc) => (
              <button key={sc} type="button" aria-pressed={sc === scope} onClick={() => setScope(sc)}>
                {sc === scope && <motion.span className="seg-pill" layoutId="region-pill" transition={PILL} aria-hidden="true" />}
                <span className="seg-text">{sc}</span>
              </button>
            ))}
          </div>
          <nav className="view-nav" aria-label="Dashboard views">
            {VIEWS.map(([id, label]) => (
              <a key={id} href={`#${id}`} aria-current={active === id ? "location" : undefined}>
                {active === id && <motion.span className="nav-pill" layoutId="view-pill" transition={PILL} aria-hidden="true" />}
                <span className="nav-text">{label}</span>
              </a>
            ))}
          </nav>
          {/* Reading progress through the dashboard, driven by scroll in CSS (demo-fixes.css). Decorative. */}
          <div className="dash-progress" aria-hidden="true">
            <span />
          </div>
        </div>
        <p className="scope-line" aria-live="polite">
          Showing <strong>{scope}</strong> · 12 weeks, {day(data.weeks[0])} to {day(data.asOf, true)} · {fmt(s.eligible)} eligible people
        </p>
        <p className="fresh-line">
          Data as of {day(data.asOf, true)} · source: {data.source} · {data.refresh} · weeks start Monday, UTC
        </p>

        <section id="summary" className="view" aria-labelledby="summary-title">
          <ViewHead id="summary" title="Summary" question="Is the product being used, and what should we do next?" />
          <div className="stats" onPointerMove={onTileMove} onPointerOut={onTileOut}>
            <StatTile label="Active people" value={pct(s.adoption)} note={`${fmt(s.active)} of ${fmt(s.eligible)} eligible used it at least once`} />
            <StatTile label="Weekly active, latest week" value={fmt(latest)} note={`${changeText}. Week 1: ${fmt(s.weeklyActive[0])}.`}>
              <Sparkline values={s.weeklyActive} label={`Weekly active people, week 1 to 12: ${s.weeklyActive.join(", ")}`} />
            </StatTile>
            <StatTile label="Median sessions per active person" value={fmt(s.medianSessions)} note="Over the 12 weeks" />
            <StatTile
              label="Searches with no results"
              value={pctOf(s.noResultAfter, all.after.searches)}
              note={`Weeks ${fixFrom} to ${lastWeek}, after the week ${fixFrom} fix; weeks 1 to ${data.fixWeek}: ${pctOf(s.noResultBefore, all.before.searches)}. Same people: ${pctOf(same.before.rate, same.before.searches)} to ${pctOf(same.after.rate, same.after.searches)}.`}
            />
          </div>
          <h3>Takeaways</h3>
          <ol className="takeaways">
            {d.takeaways.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ol>
          <h3>
            Recommended actions <span className="h3-note">(all regions)</span>
          </h3>
          <ol className="actions">
            {data.actions.map((a) => (
              <li key={a.owner}>
                <p className="act-finding">{a.finding}</p>
                <p className="act-do">
                  <strong>Action:</strong> {a.action}
                </p>
                <p className="act-meta">
                  <span>
                    <strong>Owner:</strong> {a.owner}
                  </span>
                  <span>
                    <strong>Next check:</strong> {a.check}
                  </span>
                </p>
              </li>
            ))}
          </ol>
          <h3>Weekly active people</h3>
          <LineChart
            caption="Weekly active people by week"
            values={s.weeklyActive}
            xLabels={weekLabels}
            yMax={Math.ceil(Math.max(...s.weeklyActive) / 100) * 100}
            tips={s.weeklyActive.map((v, i) => ({ value: `${fmt(v)} people`, label: weekName(i) + (i === 6 ? " · holiday week" : "") }))}
          />
          <p className="chart-note">Week 7 dips because it was a company holiday week.</p>
          <TableView title="Weekly active people" head={["Week starting", "Weekly active people"]} rows={s.weeklyActive.map((v, i) => [data.weeks[i], v])} />
        </section>

        <section id="who" className="view" aria-labelledby="who-title">
          <ViewHead id="who" title="Who" question="Which groups have adopted the product, and which have not?" />
          <h3>Share of each role&apos;s eligible people who used the product</h3>
          <BarList
            caption="Adoption by role"
            max={100}
            rows={[...d.who.rows]
              .sort((a, b) => b.rate - a.rate)
              .map((r) => ({
                label: roleN(r.role, r.eligible),
                value: r.rate,
                display: pctOf(r.rate, r.eligible),
                mark: r.lowN ? "read with care" : undefined,
                tip: { value: pctOf(r.rate, r.eligible), label: `${r.role}: ${fmt(r.active)} of ${fmt(r.eligible)} eligible${r.lowN ? ` · fewer than ${data.lowN} people: read with care` : ""}` },
              }))}
          />
          <p className="chart-note">
            {fmt(d.who.unmappedActive)} active people could not be matched to a role in the directory. They count in the
            total above but in no role bar, so each role rate is slightly understated.
            {d.who.rows.some((r) => r.lowN) && ` Roles with fewer than ${data.lowN} eligible people here are marked: read with care.`}
          </p>
          <TableView
            title="Share of each role's eligible people who used the product"
            head={["Role", "Eligible", "Active", "Adoption"]}
            rows={d.who.rows.map((r) => [r.role, r.eligible, r.active, pctOf(r.rate, r.eligible)])}
          />
          <h3>New and returning people each week</h3>
          <div className="stk-legend" aria-hidden="true">
            <span>
              <i className="stk-bottom" /> Returning: active in an earlier week too
            </span>
            <span>
              <i className="stk-top" /> New: first active week
            </span>
          </div>
          <StackedColumns
            caption="Weekly active people, split into returning and new"
            bottom={s.newReturning.map((w) => w.returning)}
            top={s.newReturning.map((w) => w.new)}
            xLabels={weekLabels}
            yMax={Math.ceil(Math.max(...s.weeklyActive) / 100) * 100}
            tips={s.newReturning.map((w, i) => ({ value: `${fmt(w.returning)} returning · ${fmt(w.new)} new`, label: `${weekName(i)} · ${fmt(w.returning + w.new)} active` }))}
          />
          <p className="chart-note">
            <strong>Stickiness:</strong> {pctOf(s.latestActiveShare, s.eligible)} of eligible people were active in the latest
            week ({fmt(latest)} of {fmt(s.eligible)}). In week {weeks}, {fmt(s.newReturning[weeks - 1].returning)} of the{" "}
            {fmt(latest)} active people had been active before.
          </p>
          <TableView
            title="New and returning people each week"
            head={["Week starting", "Returning", "New", "Weekly active"]}
            rows={s.newReturning.map((w, i) => [data.weeks[i], w.returning, w.new, w.returning + w.new])}
          />
        </section>

        <section id="what" className="view" aria-labelledby="what-title">
          <ViewHead id="what" title="What" question="Which parts of the product do people actually use?" />
          <h3>Views by page</h3>
          <BarList
            caption="Views by page"
            rows={d.what.map((p) => ({ label: p.page, value: p.views, display: fmt(p.views), tip: { value: `${fmt(p.views)} views`, label: `${p.page}: ${fmt(p.users)} people` } }))}
          />
          <p className="chart-note">A view is one page opened. Searches are counted separately (Friction), so a visit to Catalog search is one view however many searches it holds.</p>
          <TableView title="Views by page" head={["Page", "Views", "People"]} rows={d.what.map((p) => [p.page, p.views, p.users])} />
        </section>

        <section id="where" className="view" aria-labelledby="where-title">
          <ViewHead id="where" title="Where" question="Where is use concentrated: which regions, and how few pages?" />
          <div className="two-col">
            <div>
              <h3>Adoption by region</h3>
              <BarList
                caption="Adoption by region"
                max={100}
                rows={regionRows.map((r) => ({
                  label: r.region,
                  value: r.rate,
                  display: pct(r.rate),
                  mark: r.region === scope ? "(selected)" : undefined,
                  tip: { value: pct(r.rate), label: `${r.region}: ${fmt(r.active)} of ${fmt(r.eligible)} eligible` },
                }))}
              />
              <p className="chart-note">Region adoption always shows all regions, so the selected one can be compared.</p>
              <TableView title="Adoption by region" head={["Region", "Eligible", "Active", "Adoption %"]} rows={regionRows.map((r) => [r.region, r.eligible, r.active, r.rate.toFixed(1)])} />
            </div>
            <div>
              <h3>Cumulative share of views, busiest page first</h3>
              <LineChart
                caption="Cumulative share of views by page rank"
                values={d.concentration.map((c) => c.cumulative)}
                xLabels={d.concentration.map((_, i) => `${i + 1}`)}
                yMax={100}
                ySuffix="%"
                reference={{ value: 80, label: "80% of views" }}
                tips={d.concentration.map((c, i) => ({ value: `${pct(c.cumulative)} cumulative`, label: `${i + 1}. ${c.page} (${pct(c.share)} of views)` }))}
              />
              <p className="chart-note">Horizontal axis: pages ranked by views, 1 is the busiest.</p>
              <TableView title="Cumulative share of views, busiest page first" head={["Page", "Share of views %", "Cumulative %"]} rows={d.concentration.map((c) => [c.page, c.share.toFixed(1), c.cumulative.toFixed(1)])} />
            </div>
          </div>
        </section>

        <section id="gaps" className="view" aria-labelledby="gaps-title">
          <ViewHead id="gaps" title="Gaps" question="Are pages reaching the people they were built for?" />
          <p className="lede-sm">
            Each cell is the share of a role&apos;s <strong>eligible</strong> people who opened that page at least once, the
            same base as adoption on Who; n is the role&apos;s eligible people. A ring marks the group a page was built for;{" "}
            <strong>Gap</strong> marks an intended group under {data.gapAt}% of its eligible people. {gapCount}{" "}
            {gapCount === 1 ? "gap" : "gaps"} in this view.
            {lowNRows.length > 0 && (
              <>
                {" "}
                Hatched rows have fewer than {data.lowN} eligible people here: read with care. They are never flagged as gaps.
              </>
            )}
          </p>
          <div className="heat-toolbar">
            <div className="heat-mode" role="group" aria-label="Heatmap view">
              <button type="button" aria-pressed={heatMode === "flat"} onClick={() => setHeatMode("flat")}>
                Flat
              </button>
              <button type="button" aria-pressed={heatMode === "3d"} onPointerEnter={loadHeat3D} onFocus={loadHeat3D} onClick={() => setHeatMode("3d")}>
                3D
              </button>
            </div>
            <p className="heat-hint" hidden={!heat.overflows || heatMode === "3d"}>
              Scroll sideways to see all pages <span aria-hidden="true">→</span>
            </p>
          </div>
          {/* The flat heatmap stays mounted in 3D mode (hidden), so print and forced colours can show it. */}
          <div className="heat-wrap" data-more={heat.more ? "true" : undefined} data-mode={heatMode}>
            <div className="heat-scroll" role="region" aria-label="Gaps heatmap" tabIndex={0} ref={heatRef}>
              <table className="heat" ref={heatTableRef}>
                <thead>
                  <tr>
                    <th scope="col">Role</th>
                    {data.pages.map((p) => (
                      <th scope="col" key={p}>
                        {p}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {d.gaps.map((g, r) => (
                    <tr key={g.role} className={g.lowN ? "low-n" : undefined}>
                      <th scope="row">
                        {g.role} <span className="heat-n">(n={fmt(g.eligible)})</span>
                        {g.lowN && <span className="heat-care">read with care</span>}
                      </th>
                      {g.cells.map((c, col) => (
                        <td
                          key={c.page}
                          className={`${c.intended ? "intended" : ""} ${c.gap ? "gap" : ""}`}
                          style={{ background: g.lowN ? undefined : rampFor(c.reach), color: g.lowN ? undefined : inkFor(c.reach), ...({ "--r": r, "--c": col } as CSSProperties) }}
                          data-tip-value={`${pctOf(c.reach, g.eligible)} (${fmt(c.users)} of ${fmt(g.eligible)})`}
                          data-tip-label={`${g.role} · ${c.page} · of eligible ${g.role} people${c.intended ? " · built for this role" : ""}${c.gap ? " · gap" : ""}${g.lowN ? ` · fewer than ${data.lowN} people: read with care` : ""}`}
                        >
                          {pctOf(c.reach, g.eligible)}
                          {c.intended && <span className="sr-only"> built for this role</span>}
                          {c.gap && <span className="gap-flag">Gap</span>}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          {heatMode === "3d" && <Heat3D rows={d.gaps} pages={data.pages} lowN={data.lowN} onTip={show} />}
          <div className="heat-legend" aria-hidden="true">
            {RAMP_STEPS.map((r) => (
              <span key={r.color}>
                <i style={{ background: r.color }} />
                {r.from}–{r.to}% of eligible
              </span>
            ))}
            <span>
              <i className="ring" /> built for this role
            </span>
            {lowNRows.length > 0 && (
              <span>
                <i className="hatch" /> fewer than {data.lowN} people: read with care
              </span>
            )}
            {heatMode === "3d" && (
              <>
                <span className="h3d-only">
                  <i className="gap" /> orange top: gap
                </span>
                <span className="h3d-only">Column height = share of the role&apos;s eligible people who opened the page.</span>
              </>
            )}
          </div>
        </section>

        <section id="friction" className="view" aria-labelledby="friction-title">
          <ViewHead id="friction" title="Friction" question="Where do people struggle, and did the fix work?" />
          <div className="two-col">
            <div>
              <h3>Search funnel</h3>
              <BarList
                caption="Search funnel"
                max={f.funnel[0].value}
                rows={f.funnel.map((st) => ({
                  label: st.stage,
                  value: st.value,
                  display: fmt(st.value),
                  tip: { value: fmt(st.value), label: `${st.stage}: ${pct((st.value / f.funnel[0].value) * 100)} of searches` },
                }))}
              />
              <p className="chart-note">
                Counts search events, not page views. One visit to Catalog search can hold several searches or none, so the{" "}
                {fmt(f.funnel[0].value)} searches here are not the {fmt(catalogViews)} Catalog search views on What.
              </p>
              <TableView
                title="Search funnel"
                head={["Stage", "Count", "Share of searches"]}
                rows={f.funnel.map((st) => [st.stage, st.value, pct((st.value / f.funnel[0].value) * 100)])}
              />
            </div>
            <div>
              <h3>Frustrated clicks per 100 views</h3>
              <BarList
                caption="Rage and dead clicks per 100 views, top five pages"
                rows={f.struggle.map((p) => ({ label: p.page, value: p.perHundred, display: p.perHundred.toFixed(1), tip: { value: `${p.perHundred.toFixed(1)} per 100 views`, label: `${p.page}: ${fmt(p.views)} views` } }))}
              />
              <p className="chart-note">Rage clicks (repeated fast clicks) and dead clicks (clicks that do nothing).</p>
              <TableView title="Frustrated clicks per 100 views" head={["Page", "Per 100 views", "Views"]} rows={f.struggle.map((p) => [p.page, p.perHundred.toFixed(1), p.views])} />
            </div>
          </div>
          <h3>Searches with no results, by week</h3>
          <LineChart
            caption="Share of searches with no results by week"
            values={f.noResultByWeek}
            xLabels={weekLabels}
            yMax={Math.max(40, Math.ceil(Math.max(...f.noResultByWeek) / 10) * 10)}
            ySuffix="%"
            marker={{ index: data.fixWeek, label: "Search synonyms shipped" }}
            tips={f.noResultByWeek.map((v, i) => ({ value: `${pctOf(v, f.searchByWeek[i].searches)} no results`, label: `${weekName(i)} · ${fmt(f.searchByWeek[i].noResult)} of ${fmt(f.searchByWeek[i].searches)} searches` }))}
          />
          <TableView
            title="Searches with no results, by week"
            head={["Week starting", "Searches", "No results", "No-result rate"]}
            rows={f.searchByWeek.map((w, i) => [data.weeks[i], w.searches, w.noResult, pctOf(f.noResultByWeek[i], w.searches)])}
          />
          <h3>No-result rate before and after the fix</h3>
          <div
            className="compare-scroll"
            role="region"
            aria-label="No-result rate before and after the fix"
            tabIndex={compareOverflows ? 0 : undefined}
            ref={compareScrollRef}
          >
            <table className="compare">
              <thead>
                <tr>
                  <th scope="col">Group compared</th>
                  <th scope="col">{before}</th>
                  <th scope="col">{after}</th>
                  <th scope="col">Change</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">
                    Everyone who searched
                    <span className="cmp-n">
                      {fmt(all.before.people)} people before, {fmt(all.after.people)} after
                    </span>
                  </th>
                  <td>
                    {pctOf(all.before.rate, all.before.searches)}
                    <span className="cmp-n">{fmt(all.before.searches)} searches</span>
                  </td>
                  <td>
                    {pctOf(all.after.rate, all.after.searches)}
                    <span className="cmp-n">{fmt(all.after.searches)} searches</span>
                  </td>
                  <td>{change1(all.before.rate, all.after.rate)}</td>
                </tr>
                <tr>
                  <th scope="row">
                    Same people
                    <span className="cmp-n">{fmt(same.people)} who searched in both periods</span>
                  </th>
                  <td>
                    {pctOf(same.before.rate, same.before.searches)}
                    <span className="cmp-n">{fmt(same.before.searches)} searches</span>
                  </td>
                  <td>
                    {pctOf(same.after.rate, same.after.searches)}
                    <span className="cmp-n">{fmt(same.after.searches)} searches</span>
                  </td>
                  <td>{change1(same.before.rate, same.after.rate)}</td>
                </tr>
                {[
                  { name: "Same people, settled in", note: "leaving out everyone’s first two weeks", p: settled },
                  { name: "Terms the fix covered", note: data.synonyms.join(", "), p: f.periods.covered },
                  { name: "All other terms", note: "the fix did not touch these", p: f.periods.notCovered },
                ].map(({ name, note, p }) => (
                  <tr key={name}>
                    <th scope="row">
                      {name}
                      <span className="cmp-n">{note}</span>
                    </th>
                    <td>
                      {pctOf(p.before.rate, p.before.searches)}
                      <span className="cmp-n">{fmt(p.before.searches)} searches</span>
                    </td>
                    <td>
                      {pctOf(p.after.rate, p.after.searches)}
                      <span className="cmp-n">{fmt(p.after.searches)} searches</span>
                    </td>
                    <td>{change1(p.before.rate, p.after.rate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="chart-note">
            The drop starts the week the fix shipped. No group of people went without the fix, so the closest thing to a
            control is the search terms it did not cover, in the last row. Weeks 1 to {data.fixWeek} were also rapid onboarding (weekly active
            people went from {fmt(s.weeklyActive[0])} to {fmt(s.weeklyActive[data.fixWeek - 1])}), and new people search in
            their own words. The same-people row removes the change in who was searching, and the settled-in row also removes
            most of what people learned in their first weeks.
          </p>
          <h3>Top searches with no results, before and after the fix</h3>
          <div
            className="query-scroll"
            role="region"
            aria-label="Top searches with no results, before and after the fix"
            tabIndex={queryOverflows ? 0 : undefined}
            ref={queryScrollRef}
          >
            <table className="queries" ref={queryTableRef}>
              <thead>
                <tr>
                  <th scope="col">Search</th>
                  <th scope="col">
                    {before} <span className="q-sub">(before)</span>
                  </th>
                  <th scope="col">
                    {after} <span className="q-sub">(after)</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {f.queries.map((q, i) => (
                  <tr key={q.query} className={q.inFix ? "fixed" : "failing"}>
                    <th scope="row">
                      “{q.query}”<span className="q-tag">{q.inFix ? "in the fix" : "not in the fix"}</span>
                    </th>
                    {[q.before, q.after].map((p, k) => (
                      <td key={k} {...{ "data-tip-value": `${pctOf(p.rate, p.searches)} no results`, "data-tip-label": `“${q.query}”, ${k ? after : before}: ${fmt(p.noResult)} of ${fmt(p.searches)} searches` }}>
                        <span className="q-rate">{pctOf(p.rate, p.searches)}</span>
                        <span className="q-bar" aria-hidden="true">
                          <i style={{ "--v": p.rate / 100, "--i": i } as CSSProperties} />
                        </span>
                        <span className="q-n">
                          {fmt(p.noResult)} of {fmt(p.searches)}
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="chart-note">
            The rate is the share of that search that returned nothing; under it, searches with no results of all
            searches for that term. The week {fixFrom} synonyms covered {list(covered)}, which
            now almost always find a page. {list(notCovered)} {notCovered.length === 1 ? "was" : "were"} not in the fix and still
            fail{f.queries.find((q) => q.query === "price sheet" && !q.inFix) ? ": “price sheet” means Partner pricing, which was left out of the synonym list" : ""}
            {f.queries.find((q) => q.query === "roadmap" && !q.inFix) ? ", and no page answers “roadmap”" : ""}.
          </p>
        </section>

        <section id="notes" className="view" aria-labelledby="notes-title">
          <ViewHead id="notes" title="Data notes" question="What was cleaned, and how are the numbers defined?" />
          <p className="chart-note fresh-note">
            Data as of {day(data.asOf, true)} · source: {data.source} · {data.refresh}. Weeks start Monday, UTC.
          </p>
          <div className="two-col">
            <div>
              <h3>Cleaning log (all regions)</h3>
              <table className="log">
                <tbody>
                  <tr>
                    <th scope="row">Raw events</th>
                    <td>{fmt(data.notes.rawRows)}</td>
                  </tr>
                  <tr>
                    <th scope="row">Automated test accounts removed</th>
                    <td>
                      {data.notes.testAccounts} accounts, {fmt(data.notes.testRowsRemoved)} events
                    </td>
                  </tr>
                  <tr>
                    <th scope="row">Duplicate events removed</th>
                    <td>{fmt(data.notes.duplicatesRemoved)}</td>
                  </tr>
                  <tr>
                    <th scope="row">People with no matched role</th>
                    <td>{fmt(data.notes.unmappedUsers)}, kept and labelled</td>
                  </tr>
                  <tr>
                    <th scope="row">Clean events used</th>
                    <td>{fmt(data.notes.cleanRows)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div>
              <h3>Definitions</h3>
              <ul className="defs">
                <li>
                  <strong>Eligible:</strong> everyone with access to the product, by role and region. It is the base for
                  adoption, for the Gaps heatmap and for stickiness.
                </li>
                <li>
                  <strong>Active:</strong> at least one event in the period, after cleaning.
                </li>
                <li>
                  <strong>New and returning:</strong> a person is new in their first active week and returning in any later
                  week they are active. Stickiness is the latest week&apos;s active people divided by eligible people.
                </li>
                <li>
                  <strong>Week:</strong> Monday 00:00 to Sunday 23:59, UTC. Week 1 starts {day(data.weeks[0], true)}.
                </li>
                <li>
                  <strong>Searches:</strong> each query submitted in Catalog search. One visit to that page can hold several
                  searches or none, so searches are not page views.
                </li>
                <li>
                  <strong>Returned results:</strong> searches that returned at least one result.{" "}
                  <strong>Result clicked:</strong> searches where the person opened a result.
                </li>
                <li>
                  <strong>No-result rate:</strong> searches with zero results divided by searches. A period&apos;s rate pools
                  every search in it; it is not an average of weekly rates.
                </li>
                <li>
                  <strong>Same people:</strong> people who searched at least once in weeks 1 to {data.fixWeek} and at least once
                  in weeks {fixFrom} to {lastWeek}.
                </li>
                <li>
                  <strong>Reach (Gaps):</strong> the share of a role&apos;s eligible people who opened the page at least once.
                </li>
                <li>
                  <strong>Gap:</strong> a page reaching under {data.gapAt}% of the eligible people in the role it was built for.{" "}
                  {data.gapAt}% was agreed with page owners as the minimum useful reach.
                </li>
                <li>
                  <strong>Small groups:</strong> a role with fewer than {data.lowN} eligible people in the selected region is
                  hatched and marked &ldquo;read with care&rdquo;, and is never flagged as a gap or ranked.
                </li>
                <li>
                  <strong>Percentages:</strong> one decimal place, shown without decimals when the group is under 100 people
                  (or 100 searches).
                </li>
                <li>
                  <strong>Duplicate:</strong> same person, time, page and event logged twice.
                </li>
                <li>
                  <strong>Not measured:</strong> time on page and task success. This log cannot show them, so the dashboard
                  does not claim them.
                </li>
              </ul>
            </div>
          </div>
        </section>

        {tip && (
          <div className="tip" role="tooltip" ref={tipRef} style={{ left: tip.x, top: tip.y }}>
            <strong>{tip.value}</strong>
            <span>{tip.label}</span>
          </div>
        )}
      </div>
    </MotionConfig>
  );
}
