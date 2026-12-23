"use client";

// The Gaps heatmap as a small "data city": one column per role × page, its height the share of the role's
// eligible people who opened the page (the adoption base). Roles with too few eligible people in the
// selected region are drawn grey and hatched, and never flagged. CSS 3D transforms only (no WebGL). Loaded on demand by Dashboard.tsx
// when the reader picks "3D", so it costs nothing until then.
//
// Motion rules: rotation is one transform on .h3d-scene, written through --rx/--rz (never a React render
// per pointer move). Heights are transform: scaleZ(var(--h)) on each column's box, so a region switch is a
// CSS transition with a sampled spring (heat3d.css), staggered along the diagonals like the flat ripple.
// Under reduced motion nothing animates: heights, rotation buttons and reset are instant.

import { useEffect, useId, useLayoutEffect, useRef, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { animate } from "motion/react";
import { TableView, fmt, pctOf, rampFor } from "./charts";
import "./heat3d.css";

type Cell = { page: string; users: number; reach: number; intended: boolean; gap: boolean };
type Row = { role: string; eligible: number; lowN: boolean; cells: Cell[] };
const roleLabel = (g: Row) => `${g.role} (n=${fmt(g.eligible)})`;

// Scene geometry in design pixels (heat3d.css uses the same numbers); the whole scene is scaled to fit its
// panel (--fit) and centred in it (--ox, --oy).
const P = 56; // cell pitch
const HMAX = 140; // column height at 100%
const PERSPECTIVE = 1700;
// The default view. Narrow panels look a little more from above, which spreads the rows and the labels.
const viewFor = (width: number) => (width < 700 ? { rx: 46, rz: -10 } : { rx: 56, rz: -26 });
// Axis labels: size on screen whatever the scale (heat3d.css divides it by --fit). Page labels hang straight
// down from the front edge, so each takes one line of width, and any label that would still touch another
// (at a steep turn, or on a small panel) is faded out by declutter() below.
const labelPx = (width: number) => (width < 700 ? 10.5 : 12.5);
const pageSlant = () => 90;
const RX: [number, number] = [35, 70];
const RZ: [number, number] = [-60, 60];
const clamp = (v: number, [a, b]: [number, number]) => Math.min(b, Math.max(a, v));
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const RAD = Math.PI / 180;

/**
 * Where the scene lands on screen for a view, in design px around the scene centre: the floor, the tops of
 * the corner columns at full height and the axis labels (font size f), projected the way CSS does it
 * (rotateZ, then rotateX, then the perspective). Used once per resize to size and centre the scene.
 */
function sceneBounds(rx: number, rz: number, nR: number, nC: number, f: number, roleChars: number, pageChars: number, slant: number) {
  const W = nC * P;
  const D = nR * P;
  const [sz, cz, sx, cx] = [Math.sin(rz * RAD), Math.cos(rz * RAD), Math.sin(rx * RAD), Math.cos(rx * RAD)];
  const box = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  const add = (x: number, y: number) => {
    box.x0 = Math.min(box.x0, x);
    box.x1 = Math.max(box.x1, x);
    box.y0 = Math.min(box.y0, y);
    box.y1 = Math.max(box.y1, y);
  };
  const project = (x: number, y: number, z: number) => {
    const x1 = x * cz - y * sz;
    const y1 = x * sz + y * cz;
    const y2 = y1 * cx - z * sx;
    const z2 = y1 * sx + z * cx;
    const k = PERSPECTIVE / (PERSPECTIVE - z2);
    return [x1 * k, y2 * k] as const;
  };
  for (const x of [-W / 2 - 14, W / 2 + 14]) for (const y of [-D / 2 - 14, D / 2 + 14]) for (const z of [0, HMAX]) add(...project(x, y, z));
  // Role labels end 14px left of the floor and run left; page labels hang down-left at the slant.
  const roleW = roleChars * 0.55 * f;
  for (let r = 0; r < nR; r++) {
    const [x, y] = project(-W / 2 - 14, -D / 2 + r * P + P / 2, 0);
    add(x - roleW, y - f / 2);
    add(x - roleW, y + f / 2);
  }
  const pageL = pageChars * 0.55 * f;
  for (let c = 0; c < nC; c++) {
    const [x, y] = project(-W / 2 + c * P + P / 2, D / 2 + 12, 0);
    add(x - pageL * Math.cos(slant * RAD) - f / 2, y + pageL * Math.sin(slant * RAD) + f / 2);
  }
  return box;
}

export default function Heat3D({ rows, pages, lowN, onTip }: { rows: Row[]; pages: string[]; lowN: number; onTip: (el: Element | null) => void }) {
  const care = `fewer than ${lowN} people: read with care`;
  const describe = (g: Row, c: Cell) =>
    `${g.role}, ${c.page}: ${pctOf(c.reach, g.eligible)} of ${fmt(g.eligible)} eligible ${g.role} people${c.intended ? ", built for this role" : ""}${c.gap ? ", Gap" : ""}${g.lowN ? `, ${care}` : ""}`;
  const helpId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const liveRef = useRef<HTMLParagraphElement>(null);
  const view = useRef(viewFor(1000));
  const home = useRef(viewFor(1000));
  const spin = useRef<ReturnType<typeof animate> | null>(null);
  const hot = useRef<{ r: number; c: number; key: boolean } | null>(null);
  const drag = useRef<{ id: number; x: number; y: number; rx: number; rz: number; moved: boolean } | null>(null);
  const raf = useRef(0);
  const nR = rows.length;
  const nC = pages.length;

  // Fade out any axis label whose box would touch one already placed: role labels first, then page labels
  // in order. Labels face the viewer and are upright or exactly vertical, so their boxes are tight. Runs
  // once per frame at most (after a rotation is written), reading 16 boxes; it never re-renders React.
  const declutter = () => {
    const s = sceneRef.current;
    if (!s) return;
    const labels = [...s.querySelectorAll<HTMLElement>(".h3d-role"), ...s.querySelectorAll<HTMLElement>(".h3d-page")];
    const boxes = labels.map((l) => l.getBoundingClientRect());
    const kept: DOMRect[] = [];
    const gap = 2;
    labels.forEach((l, i) => {
      const b = boxes[i];
      const hit = kept.some((k) => b.left < k.right + gap && b.right + gap > k.left && b.top < k.bottom + gap && b.bottom + gap > k.top);
      if (hit) l.dataset.hide = "";
      else {
        delete l.dataset.hide;
        kept.push(b);
      }
    });
  };

  const write = () => {
    raf.current = 0;
    const s = sceneRef.current;
    if (!s) return;
    s.style.setProperty("--rx", `${view.current.rx.toFixed(2)}deg`);
    s.style.setProperty("--rz", `${view.current.rz.toFixed(2)}deg`);
    declutter();
  };
  const schedule = () => {
    if (!raf.current) raf.current = requestAnimationFrame(write);
  };

  // Turn the view to a target: a short spring, or instantly under reduced motion.
  const turnTo = (rx: number, rz: number) => {
    spin.current?.stop();
    const to = { rx: clamp(rx, RX), rz: clamp(rz, RZ) };
    if (reduced()) {
      view.current = to;
      return write();
    }
    const from = { ...view.current };
    spin.current = animate(0, 1, {
      type: "spring",
      bounce: 0.15,
      visualDuration: 0.5,
      onUpdate: (t) => {
        view.current.rx = from.rx + (to.rx - from.rx) * t;
        view.current.rz = from.rz + (to.rz - from.rz) * t;
        write();
      },
    });
  };

  const colAt = (r: number, c: number) => sceneRef.current?.querySelector<HTMLElement>(`[data-rc="${r}-${c}"]`) ?? null;

  // One highlighted column at a time, from the pointer, a tap or the keyboard. The rest step back (CSS).
  const setHot = (next: { r: number; c: number; key: boolean } | null) => {
    const prev = hot.current;
    if (prev && (!next || prev.r !== next.r || prev.c !== next.c)) colAt(prev.r, prev.c)?.removeAttribute("data-hot");
    hot.current = next;
    const s = sceneRef.current;
    if (!s) return;
    if (next) {
      colAt(next.r, next.c)?.setAttribute("data-hot", "");
      s.dataset.hot = next.key ? "key" : "";
    } else delete s.dataset.hot;
  };

  const announce = (text: string) => {
    if (liveRef.current) liveRef.current.textContent = text;
  };

  // Fit the scene into the panel at every width: scale it so its default view fills the stage, centred.
  // Labels grow in design px as the scene shrinks (heat3d.css), so the fit is solved twice.
  // Wide panels show n next to each role; narrow ones (under 700px) leave it to the tooltip and table, so the
  // labels keep clear of each other (heat3d.css hides .h3d-n there).
  const roleChars = Math.max(...rows.map((r) => roleLabel(r).length));
  const roleCharsNarrow = Math.max(...rows.map((r) => r.role.length));
  const pageChars = Math.max(...pages.map((p) => p.length));
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let lastW = -1;
    const fit = () => {
      const sw = stage.clientWidth;
      const sh = stage.clientHeight;
      if (!sw || !sh) return;
      const v = viewFor(sw);
      // A new default view only when the panel crosses the narrow/wide line, and only if the reader has not
      // turned the scene themselves.
      if (lastW < 0 || (viewFor(lastW).rx !== v.rx && view.current.rx === home.current.rx && view.current.rz === home.current.rz)) {
        home.current = v;
        view.current = { ...v };
        write();
      }
      lastW = sw;
      const lab = labelPx(sw);
      // Room at the top for the help line laid over the stage (one line, two on the narrowest panels).
      const help = (stage.previousElementSibling as HTMLElement | null)?.offsetHeight ?? 0;
      const slant = pageSlant();
      let k = 1;
      const rc = sw < 700 ? roleCharsNarrow : roleChars;
      let b = sceneBounds(v.rx, v.rz, nR, nC, lab, rc, pageChars, slant);
      for (let i = 0; i < 3; i++) {
        k = Math.min((sw - 12) / (b.x1 - b.x0), (sh - 16 - help) / (b.y1 - b.y0), 1.1);
        b = sceneBounds(v.rx, v.rz, nR, nC, lab / k, rc, pageChars, slant);
      }
      stage.style.setProperty("--lab", `${lab}px`);
      stage.style.setProperty("--slant", `${-slant}deg`);
      stage.style.setProperty("--fit", k.toFixed(4));
      stage.style.setProperty("--ox", `${(-((b.x0 + b.x1) / 2) * k).toFixed(1)}px`);
      stage.style.setProperty("--oy", `${(help / 2 - ((b.y0 + b.y1) / 2) * k).toFixed(1)}px`);
      declutter();
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(stage);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nR, nC, roleChars, roleCharsNarrow, pageChars]);

  // Entering 3D: the columns grow from the floor in a diagonal cascade (CSS keys it off data-grow).
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || reduced()) return;
    root.dataset.grow = "pending";
    let r2 = 0;
    const r1 = requestAnimationFrame(() => (r2 = requestAnimationFrame(() => (root.dataset.grow = "in"))));
    const done = window.setTimeout(() => delete root.dataset.grow, 1700 + (nR + nC) * 45);
    return () => {
      cancelAnimationFrame(r1);
      cancelAnimationFrame(r2);
      clearTimeout(done);
      delete root.dataset.grow;
    };
  }, [nR, nC]);

  // After a region switch, a column picked by keyboard keeps its tooltip, now with the new numbers.
  const dataKey = rows.map((r) => r.cells.map((c) => c.reach).join(",")).join("|");
  useEffect(() => {
    const h = hot.current;
    if (!h?.key) return;
    onTip(colAt(h.r, h.c));
    announce(describe(rows[h.r], rows[h.r].cells[h.c]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataKey]);

  // A mouse that leaves the chart un-picks its column, unless it moved onto the tooltip (which can sit over
  // a small mark, like a Gap flag). A tapped column stays picked until the next tap, like the tooltip.
  useEffect(() => {
    const onOver = (e: globalThis.PointerEvent) => {
      if (e.pointerType === "touch" || !hot.current || hot.current.key || drag.current?.moved) return;
      if (!(e.target as Element).closest?.(".h3d-stage, .tip")) setHot(null);
    };
    // A tap anywhere else clears a tapped column (the dashboard closes its tooltip the same way).
    const onDown = (e: globalThis.PointerEvent) => {
      if (hot.current && !hot.current.key && !(e.target as Element).closest?.(".h3d-stage")) setHot(null);
    };
    document.addEventListener("pointerover", onOver);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointerdown", onDown);
      // Leaving 3D (back to Flat) closes a tooltip that one of these columns opened.
      if (hot.current) onTip(null);
      spin.current?.stop();
      cancelAnimationFrame(raf.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------- Pointer: drag to rotate; hover or tap to inspect ----------
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    spin.current?.stop();
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, rx: view.current.rx, rz: view.current.rz, moved: false };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    // The button came up somewhere this element never heard about (outside the window, say): stop dragging.
    if (e.pointerType === "mouse" && e.buttons === 0) return endDrag(e);
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved) {
      if (dx * dx + dy * dy < 36) return;
      d.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.dataset.dragging = "";
      setHot(null);
      onTip(null);
    }
    view.current.rz = clamp(d.rz + dx * 0.35, RZ);
    view.current.rx = clamp(d.rx - dy * 0.3, RX);
    schedule();
  };
  const endDrag = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    delete e.currentTarget.dataset.dragging;
    if (d.moved) {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
      return;
    }
    // A tap (no drag): highlight the column under it. The dashboard's own pointerover handler has already
    // opened the tooltip for the element it hit.
    const hit = (e.target as Element).closest<HTMLElement>(".h3d-col");
    const col = e.pointerType === "touch" ? tappedCol(e.clientX, e.clientY) ?? hit : hit;
    if (col && e.type === "pointerup") {
      const [r, c] = col.dataset.rc!.split("-").map(Number);
      setHot({ r, c, key: false });
      if (col !== hit) onTip(col);
    }
  };
  // Chrome's hit test in a preserve-3d scene can hand a tap on a short front column to a taller column
  // behind it. For a tap, take the column whose top face is under the finger, nearest row first (a nearer
  // column is always drawn over a farther one).
  // A rotated top face is a slanted four-sided shape on screen, and its bounding box is larger than the
  // face, so neighbouring boxes overlap. The box is only a quick filter: the final test uses the face's
  // real corners, read from four zero-size probes placed at its corners for the moment of the tap.
  const onFace = (face: Element, x: number, y: number) => {
    const probes = ["0 0", "100% 0", "100% 100%", "0 100%"].map((at) => {
      const [l, t] = at.split(" ");
      const p = document.createElement("span");
      p.style.cssText = `position:absolute;width:0;height:0;left:${l};top:${t};pointer-events:none`;
      face.appendChild(p);
      return p;
    });
    const q = probes.map((p) => p.getBoundingClientRect());
    probes.forEach((p) => p.remove());
    // Inside a convex shape, the point sits on the same side of every edge.
    let sign = 0;
    for (let i = 0; i < 4; i++) {
      const a = q[i];
      const b = q[(i + 1) % 4];
      const cross = (b.left - a.left) * (y - a.top) - (b.top - a.top) * (x - a.left);
      if (Math.abs(cross) < 1e-6) continue;
      const s = Math.sign(cross);
      if (sign && s !== sign) return false;
      sign = s;
    }
    return true;
  };
  const tappedCol = (x: number, y: number) => {
    const s = sceneRef.current;
    if (!s) return null;
    let best: HTMLElement | null = null;
    let bestR = -1;
    for (const col of s.querySelectorAll<HTMLElement>(".h3d-col")) {
      const face = col.querySelector(".ft")!;
      const b = face.getBoundingClientRect();
      if (x < b.left || x > b.right || y < b.top || y > b.bottom) continue;
      if (!onFace(face, x, y)) continue;
      const r = Number(col.dataset.rc!.split("-")[0]);
      if (r > bestR) [best, bestR] = [col, r];
    }
    return best;
  };
  const onPointerOver = (e: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.moved) return;
    const col = (e.target as Element).closest<HTMLElement>(".h3d-col");
    if (!col) {
      if (e.pointerType === "mouse") setHot(null);
      return;
    }
    const [r, c] = col.dataset.rc!.split("-").map(Number);
    setHot({ r, c, key: false });
  };

  // ---------- Keyboard: arrows move the active column, Escape clears it ----------
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const cur = hot.current?.key ? hot.current : null;
    let r = cur?.r ?? 0;
    let c = cur?.c ?? 0;
    switch (e.key) {
      case "ArrowRight":
        if (cur) c = Math.min(nC - 1, c + 1);
        break;
      case "ArrowLeft":
        if (cur) c = Math.max(0, c - 1);
        break;
      case "ArrowDown":
        if (cur) r = Math.min(nR - 1, r + 1);
        break;
      case "ArrowUp":
        if (cur) r = Math.max(0, r - 1);
        break;
      case "Home":
        c = 0;
        break;
      case "End":
        c = nC - 1;
        break;
      case "Escape":
        if (!hot.current) return;
        e.preventDefault();
        setHot(null);
        onTip(null);
        announce("");
        return;
      default:
        return;
    }
    e.preventDefault();
    setHot({ r, c, key: true });
    onTip(colAt(r, c));
    announce(describe(rows[r], rows[r].cells[c]));
  };
  const onBlur = () => {
    if (hot.current?.key) {
      setHot(null);
      onTip(null);
    }
  };

  const tableRows = rows.map((g) => [
    `${roleLabel(g)}${g.lowN ? ", read with care" : ""}`,
    ...g.cells.map((c) => `${pctOf(c.reach, g.eligible)}${c.intended ? " (built for)" : ""}${c.gap ? " Gap" : ""}`),
  ]);

  return (
    <div className="h3d" ref={rootRef}>
      <div className="h3d-tools" role="group" aria-label="3D view controls">
        <button type="button" onClick={() => turnTo(view.current.rx, view.current.rz - 20)} aria-label="Rotate left" title="Rotate left">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M7 4 3 8l4 4M3.5 8H12a5 5 0 0 1 0 10H9" />
          </svg>
        </button>
        <button type="button" onClick={() => turnTo(view.current.rx, view.current.rz + 20)} aria-label="Rotate right" title="Rotate right">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="m13 4 4 4-4 4M16.5 8H8a5 5 0 0 0 0 10h3" />
          </svg>
        </button>
        <button type="button" onClick={() => turnTo(view.current.rx + 10, view.current.rz)} aria-label="Tilt toward the floor" title="Tilt down">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M10 3v13M5 11l5 5 5-5" />
          </svg>
        </button>
        <button type="button" onClick={() => turnTo(view.current.rx - 10, view.current.rz)} aria-label="Tilt toward the side" title="Tilt up">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M10 17V4M5 9l5-5 5 5" />
          </svg>
        </button>
        <button type="button" className="h3d-reset" aria-label="Reset view" onClick={() => turnTo(home.current.rx, home.current.rz)}>
          Reset
        </button>
      </div>
      <div className="h3d-view">
      {/* Sits over the top-left corner of the stage, which the scene leaves empty (see the fit above). */}
      <p className="h3d-help" id={helpId}>
        Drag to turn. Arrow keys step through the columns; Escape clears.
        <span className="sr-only"> Column height is the share of the role&apos;s eligible people who opened the page. An orange top marks a gap. Grey hatched columns are roles with {care}.</span>
      </p>
      <div
        className="h3d-stage"
        ref={stageRef}
        role="application"
        tabIndex={0}
        aria-roledescription="3D column chart"
        aria-label="Gaps in 3D: roles by pages"
        aria-describedby={helpId}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
        onPointerOver={onPointerOver}
        onKeyDown={onKeyDown}
        onBlur={onBlur}
      >
        <div className="h3d-fit" aria-hidden="true">
          <div className="h3d-scene" ref={sceneRef} style={{ width: nC * P, height: nR * P, marginLeft: -(nC * P) / 2, marginTop: -(nR * P) / 2 }}>
            <div className="h3d-floor" />
            {rows.map((g, r) => (
              <span className="h3d-label h3d-role" key={g.role} style={{ "--x": "-14px", "--y": `${r * P + P / 2}px` } as CSSProperties}>
                {g.role}
                <span className="h3d-n"> (n={fmt(g.eligible)})</span>
              </span>
            ))}
            {pages.map((p, c) => (
              <span className="h3d-label h3d-page" key={p} style={{ "--x": `${c * P + P / 2}px`, "--y": `${nR * P + 12}px` } as CSSProperties}>
                {p}
              </span>
            ))}
            {rows.map((g, r) =>
              g.cells.map((cell, c) => (
                <div
                  key={cell.page}
                  className={`h3d-col${cell.intended ? " intended" : ""}${cell.gap ? " gap" : ""}${g.lowN ? " low-n" : ""}`}
                  data-rc={`${r}-${c}`}
                  data-tip-value={`${pctOf(cell.reach, g.eligible)} (${fmt(cell.users)} of ${fmt(g.eligible)})`}
                  data-tip-label={`${g.role} · ${cell.page} · of eligible ${g.role} people${cell.intended ? " · built for this role" : ""}${cell.gap ? " · gap" : ""}${g.lowN ? ` · ${care}` : ""}`}
                  style={
                    {
                      left: c * P,
                      top: r * P,
                      "--h": Math.max(cell.reach, 0.8) / 100,
                      "--r": r,
                      "--c": c,
                      "--fill": g.lowN ? "#c9ccd3" : rampFor(cell.reach),
                    } as CSSProperties
                  }
                >
                  <div className="h3d-box">
                    <i className="f fb" />
                    <i className="f fl" />
                    <i className="f fr" />
                    <i className="f ff" />
                    <i className="f ft" data-tip-anchor={cell.gap ? undefined : ""} />
                  </div>
                  {/* A gap is often a short column behind tall ones, so it also gets a flag on a pole that
                      stands above every column and always faces the viewer. */}
                  {cell.gap && (
                    <>
                      <i className="h3d-pole" />
                      <b className="h3d-flag" data-tip-anchor="">
                        Gap
                      </b>
                    </>
                  )}
                </div>
              )),
            )}
          </div>
        </div>
      </div>
      </div>
      <p className="sr-only" aria-live="polite" ref={liveRef} />
      <TableView title="Gaps heatmap, share of each role's eligible people" head={["Role", ...pages]} rows={tableRows} />
    </div>
  );
}
