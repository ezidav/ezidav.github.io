import { site } from "@/content/site";

// The photo stands inside a dashed loop: 1 Requirements, 2 Build, 3 Test with users, 4 Report.
// The loop draws itself once, clockwise from the top, in plain CSS (see .loop-mask in
// globals.css), so it starts at first paint without waiting for any JavaScript. Reduced-motion
// readers, and browsers that don't animate, see the finished loop.
const SIZE = 340;
const R = 166;

export default function HeroFigure() {
  return (
    <div className="stand">
      <svg className="ring" viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true">
        <defs>
          <mask id="loop-reveal">
            <circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={R}
              fill="none"
              stroke="#fff"
              strokeWidth={8}
              transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
              className="loop-mask"
              pathLength={1}
            />
          </mask>
        </defs>
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={R}
          fill="none"
          stroke="var(--accent-soft)"
          strokeWidth={2}
          strokeDasharray="7 7"
          mask="url(#loop-reveal)"
        />
      </svg>

      <picture>
        <source
          type="image/webp"
          srcSet="/img/david-portrait-420.webp 420w, /img/david-portrait-640.webp 640w, /img/david-portrait-900.webp 900w"
          sizes="(max-width: 820px) 250px, 300px"
        />
        <img
          className="photo"
          src="/img/david-portrait-640.png"
          srcSet="/img/david-portrait-420.png 420w, /img/david-portrait-640.png 640w, /img/david-portrait-900.png 900w"
          sizes="(max-width: 820px) 250px, 300px"
          width={933}
          height={1400}
          alt={`${site.name}, smiling, arms folded, in a grey t-shirt`}
          fetchPriority="high"
        />
      </picture>

      <ol aria-label="How I work" className="loop-steps" role="list">
        {site.loop.map((step, i) => (
          <li key={step} className={`node n${i + 1}`}>
            <b aria-hidden="true">{i + 1}</b>
            {step}
          </li>
        ))}
      </ol>
    </div>
  );
}
