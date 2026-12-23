import Link from "next/link";
import { now } from "@/content/site";

// Current focus, in plain text. The role title already sits in the hero, so it is not repeated here.
export default function NowSection() {
  return (
    <section id="now" className="block now" aria-labelledby="now-title">
      <h2 id="now-title">What I&rsquo;m working on</h2>
      <div className="now-grid">
        <div className="now-main">
          <p className="now-meta">
            {now.org} · {now.when}
          </p>
          <p className="now-summary">{now.summary}</p>
          <ul className="now-scope">
            {now.scope.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>
        <ul className="now-also">
          {now.alsoNow.map((a) => (
            <li key={a.label}>
              <span className="now-also-label">{a.label}</span>
              <Link href={a.href} prefetch={false}>
                {a.text}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
