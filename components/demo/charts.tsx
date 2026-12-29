// Chart pieces for the synthetic usage dashboard. Plain HTML + a little SVG, no chart library.
// Rules followed: one hue (cobalt), bars <= 24px with a 4px rounded data end, square at the
// baseline; hairline solid gridlines; text in ink colors, never the series color; every chart
// has a table view; each mark (or week column) is a pointer hit target with a tooltip. Marks are not
// tab stops: keyboard and screen-reader users get the same numbers from each chart's "Show table".

"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { animate } from "motion/react";

// Motion is a progressive enhancement. The server renders every final value, content waiting off screen
// stays visible, and nothing moves when the reader asks for reduced motion.
const EASE = [0.22, 1, 0.36, 1] as const;
/** A block first seen higher than this share of the viewport was jumped to, not scrolled to: no entrance. */
export const JUMPED = 0.7;
const prefersReduced = () => typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const vars = (v: Record<string, number>) => Object.fromEntries(Object.entries(v).map(([k, n]) => [`--${k}`, n])) as CSSProperties;

/**
 * Animates a chart in the first time it is scrolled to. A chart waiting below the fold stays fully drawn, so
 * a full-page capture, a slow device or a missed observer never shows an empty panel. As its top edge comes
 * into view it is set back to its start state ("pending") and plays from there: once a slice of it is on
 * screen, or after a short wait if the reader stops scrolling. A chart already on screen at mount, or one
 * jumped to, is left as rendered. CSS keys the motion off data-reveal, so without JS, or under reduced
 * motion, the attribute is never set.
 */
export function useReveal<T extends Element>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current as (T & { dataset: DOMStringMap }) | null;
    if (!el || prefersReduced() || typeof IntersectionObserver === "undefined") return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    let raf = 0;
    let wait = 0;
    let timer = 0;
    let playIo: IntersectionObserver | undefined;
    const play = () => {
      playIo?.disconnect();
      clearTimeout(wait);
      // Two frames: the start state must paint once before the transition to "in" can run.
      raf = requestAnimationFrame(
        () =>
          (raf = requestAnimationFrame(() => {
            el.dataset.reveal = "in";
            // Once the entrance has played, "done" drops its transitions, so a later data change can
            // animate the same marks without a delayed CSS transition fighting it.
            timer = window.setTimeout(() => (el.dataset.reveal = "done"), 1800);
          })),
      );
    };
    const enterIo = new IntersectionObserver((entries) => {
      const e = entries.find((x) => x.isIntersecting);
      if (!e) return;
      enterIo.disconnect();
      // Jumped to (a view link, End key): it is already in plain sight, so it is not taken away.
      if (e.boundingClientRect.top < window.innerHeight * JUMPED) return;
      el.dataset.reveal = "pending";
      playIo = new IntersectionObserver((es) => es.some((x) => x.isIntersecting) && play(), { rootMargin: "0px 0px -10% 0px" });
      playIo.observe(el);
      wait = window.setTimeout(play, 500);
    });
    enterIo.observe(el);
    return () => {
      enterIo.disconnect();
      playIo?.disconnect();
      cancelAnimationFrame(raf);
      clearTimeout(wait);
      clearTimeout(timer);
      el.dataset.reveal = "done";
    };
  }, []);
  return ref;
}

/** Eases an array of numbers to new values when the data changes (for example a region switch). */
function useTweened(values: number[]) {
  const [shown, setShown] = useState(values);
  const shownRef = useRef(values);
  const key = values.join(",");
  useEffect(() => {
    const to = key.split(",").map(Number);
    const from = shownRef.current;
    const set = (v: number[]) => {
      shownRef.current = v;
      setShown(v);
    };
    if (from.join(",") === key) return;
    if (prefersReduced() || from.length !== to.length) return set(to);
    const c = animate(0, 1, { duration: 0.6, ease: EASE, onUpdate: (t) => set(to.map((v, i) => from[i] + (v - from[i]) * t)) });
    return () => c.stop();
  }, [key]);
  return shown;
}

/**
 * A KPI number. It shows its final value from the first paint (rendered on the server, never counted up
 * from zero) and only eases from the old value to the new one when the data changes, for example on a
 * region switch. The final value is the only text screen readers get.
 */
export function CountUp({ value }: { value: string }) {
  const m = value.match(/^([\d,]+(?:\.\d+)?)(.*)$/);
  const target = m ? parseFloat(m[1].replace(/,/g, "")) : NaN;
  const decimals = m ? (m[1].split(".")[1] ?? "").length : 0;
  const suffix = m ? m[2] : "";
  const [shown, setShown] = useState(value);
  // The number currently on screen, as far as the animation is concerned. It starts at the target, so
  // mounting animates nothing; a later data change eases from wherever the number is.
  const current = useRef(target);
  useEffect(() => {
    if (Number.isNaN(target) || prefersReduced() || current.current === target) {
      current.current = target;
      return setShown(value);
    }
    const start = current.current;
    const c = animate(start, target, {
      duration: 0.6,
      ease: EASE,
      onUpdate: (v) => {
        current.current = v;
        setShown(v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix);
      },
      onComplete: () => {
        current.current = target;
        setShown(value);
      },
    });
    return () => c.stop();
  }, [target, value, decimals, suffix]);
  return (
    <>
      <span aria-hidden="true">{shown}</span>
      <span className="sr-only">{value}</span>
    </>
  );
}

export const fmt = (n: number) => n.toLocaleString("en-US");
/** Percentages have one decimal place: 25.0%, 7.6%. */
export const pct = (n: number) => `${n.toFixed(1)}%`;
/**
 * A percentage whose base (the group it is a share of) is known. Under 100 people or events it is shown as
 * a whole number (25%), since a decimal would claim precision the group cannot give; otherwise as pct().
 * scripts/demo-data.mjs writes its text with the same rule.
 */
export const pctOf = (n: number, base: number) => (base < 100 ? `${Math.round(n)}%` : pct(n));

export type Tip = { value: string; label: string };
const tipProps = (t: Tip) => ({ "data-tip-value": t.value, "data-tip-label": t.label });

export function StatTile({ label, value, note, children }: { label: string; value: string; note?: string; children?: ReactNode }) {
  return (
    <div className="stat">
      <span className="stat-sheen" aria-hidden="true" />
      <p className="stat-label">{label}</p>
      <p className="stat-value">
        <CountUp value={value} />
      </p>
      {note && <p className="stat-note">{note}</p>}
      {children}
    </div>
  );
}

export function Sparkline({ values, label }: { values: number[]; label: string }) {
  const ref = useReveal<SVGSVGElement>();
  const shown = useTweened(values);
  const max = Math.max(...shown);
  const pts = shown.map((v, i) => `${(i / (shown.length - 1)) * 100},${100 - (v / max) * 92}`).join(" ");
  return (
    <svg ref={ref} className="spark" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label={label}>
      <polyline points={pts} fill="none" stroke="var(--viz-1)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export type BarRow = { label: string; value: number; display: string; tip: Tip; mark?: string };

const BAR_EASE = [0.3, 1.25, 0.55, 1] as const;
const scaleOf = (el: Element) => new DOMMatrixReadOnly(getComputedStyle(el).transform).a || 1;
const shiftOf = (el: Element, axis: "e" | "f") => new DOMMatrixReadOnly(getComputedStyle(el).transform)[axis];

/**
 * When the data changes (a region switch), each bar keeps its new, exactly proportional width in layout and
 * eases there with a transform only: the bar scales from the length it showed, its value label slides with
 * its end, and a row that changes rank slides to its new place. Interrupting it (rapid clicks) starts from
 * whatever is on screen. Every transform is cleared when it finishes.
 */
function useBarMorph(ref: RefObject<HTMLDivElement | null>, rows: { label: string; pct: number }[]) {
  const prev = useRef<Map<string, { pct: number; index: number }> | null>(null);
  const running = useRef<ReturnType<typeof animate>[]>([]);
  const key = rows.map((r) => `${r.label}:${r.pct.toFixed(3)}`).join("|");
  useLayoutEffect(() => {
    const list = ref.current;
    const before = prev.current;
    prev.current = new Map(rows.map((r, index) => [r.label, { pct: r.pct, index }]));
    const state = list?.dataset.reveal;
    if (!list || !before || prefersReduced() || state === "pending" || state === "in") return;
    if (rows.every((r, i) => before.get(r.label)?.pct === r.pct && before.get(r.label)?.index === i)) return;
    const els = [...list.querySelectorAll<HTMLElement>(":scope > .bar-row")];
    const jobs: (() => void)[] = [];
    els.forEach((row, i) => {
      const was = before.get(rows[i]?.label);
      if (!was) return;
      const bar = row.querySelector<HTMLElement>(".bar");
      const value = row.querySelector<HTMLElement>(".bar-value");
      const track = bar?.parentElement;
      if (!bar || !value || !track) return;
      // Read everything (including any transform still running) before touching anything.
      const cs = getComputedStyle(track);
      const content = track.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const oldW = (was.pct / 100) * content * scaleOf(bar);
      const oldLabelX = (was.pct / 100) * content + shiftOf(value, "e");
      const newW = bar.offsetWidth;
      const slot = els[was.index];
      const dy = slot && was.index !== i ? slot.offsetTop - row.offsetTop + shiftOf(row, "f") : shiftOf(row, "f");
      jobs.push(() => {
        const opts = { duration: 0.7, ease: BAR_EASE, delay: i * 0.035 };
        if (newW > 0.5 && Math.abs(oldW - newW) > 0.5) {
          bar.style.transformOrigin = "left center";
          running.current.push(animate(bar, { transform: [`scaleX(${oldW / newW})`, "scaleX(1)"] }, opts));
          running.current.push(animate(value, { transform: [`translateX(${oldLabelX - newW}px)`, "translateX(0px)"] }, opts));
        }
        if (Math.abs(dy) > 0.5) running.current.push(animate(row, { transform: [`translateY(${dy}px)`, "translateY(0px)"] }, { ...opts, duration: 0.6, ease: EASE }));
      });
    });
    running.current.forEach((a) => a.stop());
    running.current = [];
    for (const el of list.querySelectorAll<HTMLElement>(".bar-row, .bar, .bar-value")) el.style.transform = "";
    jobs.forEach((j) => j());
    const mine = running.current;
    // Motion writes the final keyframe inline as it finishes; clear it a frame later.
    Promise.all(mine.map((a) => a.finished)).then(() =>
      requestAnimationFrame(() => {
        if (running.current !== mine) return;
        for (const el of list.querySelectorAll<HTMLElement>(".bar-row, .bar, .bar-value")) el.style.transform = "";
      }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => {
    const list = ref.current;
    return () => {
      running.current.forEach((a) => a.stop());
      running.current = [];
      list?.querySelectorAll<HTMLElement>(".bar-row, .bar, .bar-value").forEach((el) => (el.style.transform = ""));
    };
  }, [ref]);
}

export function BarList({ rows, max, caption }: { rows: BarRow[]; max?: number; caption: string }) {
  const top = max ?? Math.max(...rows.map((r) => r.value));
  const ref = useReveal<HTMLDivElement>();
  useBarMorph(ref, rows.map((r) => ({ label: r.label, pct: top > 0 ? (r.value / top) * 100 : 0 })));
  return (
    <div className="bars" role="list" aria-label={caption} ref={ref}>
      {rows.map((r, i) => (
        <div className="bar-row" role="listitem" key={r.label} style={vars({ i })} {...tipProps(r.tip)}>
          <span className="bar-label">
            {r.label}
            {r.mark && <span className="bar-mark"> {r.mark}</span>}
          </span>
          <span className="bar-track">
            {/* Exactly proportional: the width is a share of the track's content box, and the value label sits
                in the track's right padding (demo-fixes.css), so the label never squeezes the bar. */}
            <span className="bar" style={{ width: `${top > 0 ? (r.value / top) * 100 : 0}%` }} />
            <span className="bar-value">{r.display}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

export function LineChart({
  values,
  xLabels,
  yMax,
  ySuffix = "",
  tips,
  marker,
  reference,
  caption,
}: {
  values: number[];
  xLabels: string[];
  yMax: number;
  ySuffix?: string;
  tips: Tip[];
  marker?: { index: number; label: string };
  reference?: { value: number; label: string };
  caption: string;
}) {
  const n = values.length;
  const ref = useReveal<HTMLDivElement>();
  const shown = useTweened(values);
  const x = (i: number) => (i / (n - 1)) * 100;
  const y = (v: number) => 100 - (v / yMax) * 100;
  const ticks = [0, yMax / 4, yMax / 2, (yMax * 3) / 4, yMax];
  const pts = shown.map((v, i) => `${x(i)},${y(v)}`).join(" ");
  return (
    <figure className="line" aria-label={caption}>
      <div className="line-plot" ref={ref}>
        {ticks.map((t) => (
          <div className="grid" key={t} style={{ top: `${y(t)}%` }} aria-hidden="true">
            <span>
              {fmt(Math.round(t))}
              {ySuffix}
            </span>
          </div>
        ))}
        {reference && (
          <div className="ref-h" style={{ top: `${y(reference.value)}%` }} aria-hidden="true">
            <span>{reference.label}</span>
          </div>
        )}
        {marker && (
          <div className={`ref-v${marker.index > n / 2 ? " flip" : ""}`} style={{ left: `${x(marker.index - 0.5)}%` }}>
            <span>{marker.label}</span>
          </div>
        )}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polygon points={`0,100 ${pts} 100,100`} fill="var(--viz-1)" opacity="0.1" />
          <polyline points={pts} fill="none" stroke="var(--viz-1)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        {shown.map((v, i) => (
          <span className="dot" key={`d${i}`} style={{ left: `${x(i)}%`, top: `${y(v)}%`, ...vars({ i }) }} />
        ))}
        {values.map((_, i) => (
          <span className="col" key={`c${i}`} style={{ left: `${x(i) - 50 / (n - 1)}%`, width: `${100 / (n - 1)}%` }} {...tipProps(tips[i])} />
        ))}
      </div>
      <div className="line-x" aria-hidden="true">
        {xLabels.map((l, i) => (
          <span key={l} style={{ left: `${x(i)}%` }} className={i % 2 ? "odd" : ""}>
            {l}
          </span>
        ))}
      </div>
    </figure>
  );
}

// Sequential cobalt ramp, light to dark (magnitude: share of a role that used a page).
const RAMP = ["#e9ecfb", "#c9d1f6", "#9eacef", "#6f84e5", "#2f4bd8", "#1c2f97"];
const STEP = 100 / RAMP.length;
export const rampFor = (pct: number) => RAMP[Math.min(RAMP.length - 1, Math.floor(pct / STEP))];
export const inkFor = (pct: number) => (pct >= STEP * 4 ? "#ffffff" : "#15202b");
export const RAMP_STEPS = RAMP.map((color, i) => ({ color, from: Math.round(i * STEP), to: Math.round((i + 1) * STEP) }));

/**
 * Stacked columns, one per week: a bottom series and a top series that add up to the column's total.
 * Same motion as the other charts: the columns grow in when first scrolled to (useReveal; CSS keys off
 * data-reveal) and ease to new heights on a region switch (useTweened). Heights are exactly proportional:
 * each segment's height is its value as a share of yMax.
 */
export function StackedColumns({
  bottom,
  top,
  xLabels,
  yMax,
  tips,
  caption,
}: {
  bottom: number[];
  top: number[];
  xLabels: string[];
  yMax: number;
  tips: Tip[];
  caption: string;
}) {
  const n = bottom.length;
  const ref = useReveal<HTMLDivElement>();
  const shown = useTweened([...bottom, ...top]);
  const lo = shown.slice(0, n);
  const hi = shown.slice(n);
  const h = (v: number) => `${(Math.max(0, v) / yMax) * 100}%`;
  const ticks = [0, yMax / 4, yMax / 2, (yMax * 3) / 4, yMax];
  return (
    <figure className="line stk" aria-label={caption}>
      <div className="line-plot stk-plot" ref={ref}>
        {ticks.map((t) => (
          <div className="grid" key={t} style={{ top: `${100 - (t / yMax) * 100}%` }} aria-hidden="true">
            <span>{fmt(Math.round(t))}</span>
          </div>
        ))}
        {lo.map((v, i) => (
          <div className="stk-col" key={i} style={{ left: `${((i + 0.5) / n) * 100}%`, ...vars({ i }) }} aria-hidden="true">
            <span className="stk-seg stk-bottom" style={{ height: h(v) }} />
            <span className="stk-seg stk-top" style={{ height: h(hi[i]) }} />
          </div>
        ))}
        {bottom.map((_, i) => (
          <span className="col" key={`c${i}`} style={{ left: `${(i / n) * 100}%`, width: `${100 / n}%` }} {...tipProps(tips[i])} />
        ))}
      </div>
      <div className="line-x" aria-hidden="true">
        {xLabels.map((l, i) => (
          <span key={l} style={{ left: `${((i + 0.5) / n) * 100}%` }} className={i % 2 ? "odd" : ""}>
            {l}
          </span>
        ))}
      </div>
    </figure>
  );
}

/** True while the element is wider inside than out, so it scrolls sideways. */
export function useOverflows<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [overflows, setOverflows] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const update = () => setOverflows(el.scrollWidth - el.clientWidth > 1);
    update();
    // Fires when the <details> opens (the box goes from 0 to its size) and on every resize or zoom.
    const ro = new ResizeObserver(update);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, []);
  return [ref, overflows] as const;
}

export function TableView({
  head,
  rows,
  title,
  summary = "Show table",
}: {
  head: string[];
  rows: (string | number)[][];
  /** The chart's visible title, read after the summary so each "Show table" has its own name. */
  title: string;
  summary?: string;
}) {
  const [scrollRef, overflows] = useOverflows<HTMLDivElement>();
  return (
    <details className="table-view">
      <summary>
        {summary}
        <span className="sr-only">: {title}</span>
      </summary>
      {/* A named region, and a tab stop while it scrolls sideways, so keyboard users can scroll it
          (WebKit does not make scroll boxes focusable on its own). */}
      <div className="table-scroll" role="region" aria-label={`Table: ${title}`} tabIndex={overflows ? 0 : undefined} ref={scrollRef}>
        <table>
          <thead>
            <tr>
              {head.map((h) => (
                <th key={h} scope="col">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                {r.map((c, j) =>
                  j === 0 ? (
                    <th key={j} scope="row">
                      {c}
                    </th>
                  ) : (
                    <td key={j}>{typeof c === "number" ? fmt(c) : c}</td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
