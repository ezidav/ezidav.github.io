// Bar chart in the picture slot of a project card. Server-rendered SVG, no JavaScript.
// Bars grow in with CSS on load; reduced-motion users get them at full height.
type Props = { label: string; values: number[]; markAt: number; unit: string };

export default function MiniChart({ label, values, markAt, unit }: Props) {
  const W = 240;
  const H = 104;
  const gap = 4;
  const bw = (W - gap * (values.length - 1)) / values.length;
  const max = Math.max(...values);
  const before = values.slice(0, markAt);
  const after = values.slice(markAt);
  const avg = (a: number[]) => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1);
  const summary = `${label}: about ${avg(before)}${unit} a week before the fix, about ${avg(after)}${unit} after it.`;

  return (
    <figure className="mini-chart">
      <figcaption>{label}</figcaption>
      <svg viewBox={`0 0 ${W} ${H + 14}`} role="img" aria-label={summary}>
        {values.map((v, i) => {
          const h = Math.max(2, (v / max) * H);
          return (
            <rect
              key={i}
              className={i >= markAt ? "mc-bar after" : "mc-bar"}
              x={i * (bw + gap)}
              y={H - h}
              width={bw}
              height={h}
              rx={1.5}
              style={{ animationDelay: `${i * 35}ms` }}
            />
          );
        })}
        <line className="mark" x1={markAt * (bw + gap) - gap / 2} x2={markAt * (bw + gap) - gap / 2} y1={0} y2={H} />
        <text className="mark-label" x={markAt * (bw + gap) + 2} y={H + 12}>
          fix shipped
        </text>
      </svg>
    </figure>
  );
}
