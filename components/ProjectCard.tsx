import Link from "next/link";
import MiniChart from "@/components/MiniChart";
import type { Project } from "@/content/site";

export default function ProjectCard({ project }: { project: Project }) {
  const href = `/work/${project.slug}/`;
  return (
    <article className="card">
      <div className={project.chart ? "thumb chart" : project.image ? "thumb" : "thumb mark"}>
        {project.chart ? (
          <MiniChart {...project.chart} />
        ) : project.image ? (
          <img
            src={project.image.src}
            srcSet={project.image.srcSet}
            sizes="(max-width: 640px) calc(100vw - 40px), (max-width: 1023px) 36vw, 320px"
            width={project.image.width}
            height={project.image.height}
            alt=""
            loading="lazy"
          />
        ) : (
          <span aria-hidden="true">{project.title}</span>
        )}
      </div>
      <div className="body">
        <p className="kind">{project.kind}</p>
        <h3>
          {/* No prefetch: it would pull each case study's large screenshot into the home page. */}
          <Link href={href} prefetch={false}>
            {project.title}
            <span className="sr-only">: read the case study</span>
          </Link>
        </h3>
        <p className="card-q">{project.question}</p>
        <p className="card-result">{project.result}</p>
        <p className="built-with">
          <span className="sr-only">Built with: </span>
          {project.tags.join(" · ")}
        </p>
        <div className="card-foot">
          {/* Decorative: the whole card is already a link to the case study through the title. */}
          <span className="card-cta" aria-hidden="true">
            Read the case study →
          </span>
          {project.demo && (
            <Link className="card-demo" href={project.demo} prefetch={false}>
              Open the live demo
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
