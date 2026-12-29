import Link from "next/link";
import HeroFigure from "@/components/HeroFigure";
import ProjectCard from "@/components/ProjectCard";
import ExperienceTimeline from "@/components/ExperienceTimeline";
import NowSection from "@/components/NowSection";
import Ruler from "@/components/Ruler";
import CopyEmail from "@/components/CopyEmail";
import { hasResume, resumeHref, resumeLabel } from "@/lib/resume";
import { about, capabilities, certifications, education, openSource, projects, recognition, site, writing } from "@/content/site";

import { builtToday } from "@/lib/today";

const today = builtToday();

export default function Home() {
  return (
    <div className="wrap">
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-text">
          <h1 id="hero-title">{site.headline}</h1>
          <p className="role">
            <strong>{site.role}</strong> <span className="role-place">{site.location}</span>
          </p>
          <p className="focus">{site.focus}</p>
          <div className="btns">
            {hasResume && (
              <a className="btn primary" href={resumeHref}>
                {resumeLabel}
              </a>
            )}
            <a className="btn" href={`mailto:${site.email}`}>
              {site.email}
            </a>
          </div>
          <p className="quiet-links">
            <a href={site.linkedin}>LinkedIn</a>
            <a href={site.github}>GitHub</a>
          </p>
        </div>
        <HeroFigure />
      </section>
      <Ruler />

      <NowSection />

      <section id="work" aria-labelledby="work-title">
        <h2 id="work-title" className="section-title">
          Selected work
        </h2>
        <div className="cards">
          {projects.map((p) => (
            <ProjectCard key={p.slug} project={p} />
          ))}
        </div>
      </section>




      <section id="experience" className="block" aria-labelledby="exp-title">
        <div className="section-head">
          <h2 id="exp-title">Roles and projects, 2022 to present</h2>
          <Link className="see-all" href="/experience/">
            Full experience
          </Link>
        </div>
        <ExperienceTimeline defaultOpen="current-role" today={today} />
      </section>

      <section id="capabilities" className="block" aria-labelledby="cap-title">
        <h2 id="cap-title">What I work with</h2>
        <dl className="cap-list">
          {capabilities.map((c) => (
            <div className="cap-row" key={c.group}>
              <dt>
                {c.group}
                <span className="cap-use">{c.use}</span>
              </dt>
              <dd>{c.items.join(" · ")}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="education" className="block split" aria-labelledby="edu-title">
        <div>
          <h2 id="edu-title">Education</h2>
          <p className="edu-school">{education.school}</p>
          <p className="edu-line">
            {education.degree} · {education.year}
          </p>
          <p className="edu-minors">{education.minors}</p>
        </div>
      <div className="edu-certs">
        <h3 id="certs-title">Certifications</h3>
        <table className="certs">
          <thead>
            <tr>
              <th scope="col">Certification</th>
              <th scope="col">Issuer</th>
              <th scope="col">Date</th>
            </tr>
          </thead>
          <tbody>
            {certifications.map((c) => (
              <tr key={c.name}>
                <td>{c.href ? <a href={c.href}>{c.name}</a> : c.name}</td>
                <td>{c.issuer}</td>
                <td>{c.date}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="recognition">
          <strong>Recognition:</strong> {recognition.join(" · ")}
        </p>
      </div>
      </section>

      <section id="writing" className="block writing" aria-labelledby="writing-title">
        <h2 id="writing-title">Writing</h2>
        <ul className="writing-list">
          {writing.map((w) => (
            <li key={w.slug}>
              <article className="card writing-card">
                <div className="body">
                  <div className="writing-head">
                    <p className="kind">
                      {w.kind} · {w.readTime}
                    </p>
                    <h3>
                      <Link href={`/writing/${w.slug}/`} prefetch={false}>
                        {w.title}
                      </Link>
                    </h3>
                  </div>
                  <p>{w.summary}</p>
                </div>
              </article>
            </li>
          ))}
        </ul>
      </section>

      <section className="block split" aria-labelledby="about-title">
        <div>
          <p className="eyebrow">About</p>
          <h2 id="about-title">How I work</h2>
        </div>
        <div>
          {about.map((para) => (
            <p key={para.slice(0, 24)}>{para}</p>
          ))}
          <p>
            <Link href="/experience/">See my experience at Red Hat</Link>
          </p>
        </div>
      </section>

      <section className="block split" aria-labelledby="os-title">
        <div>
          <h2 id="os-title">Public contributions</h2>
        </div>
        <ul className="entries">
          {openSource.map((o) => (
            <li className="entry" key={o.title}>
              <h3>{o.title}</h3>
              <p className="meta">{o.when}</p>
              <p>{o.text}</p>
              <a href={o.href}>
                {o.linkLabel}
                <span className="sr-only">: {o.title}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>


      <section id="contact" className="block" aria-labelledby="contact-title">
        <p className="eyebrow">Contact</p>
        <h2 id="contact-title">{site.contactLine}</h2>
        <p className="contact-roles">Based in Raleigh, NC. Email is the fastest way to reach me.</p>
        <div className="btns">
          <a className="btn primary" href={`mailto:${site.email}`}>
            Email {site.email}
          </a>
          <CopyEmail email={site.email} />
          {hasResume && (
            <a className="btn" href={resumeHref}>
              {resumeLabel}
            </a>
          )}
          <a className="btn" href={site.linkedin}>
            LinkedIn
          </a>
        </div>
      </section>
    </div>
  );
}
