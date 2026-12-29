import type { Metadata } from "next";
import { pageMeta } from "@/lib/meta";
import CaseStudy from "@/components/CaseStudy";

export const metadata: Metadata = pageMeta("/work/griot-and-grits/", "Griot & Grits", "Public website for an AI-driven oral history project. David Ogbonnaya co-built the public version and reviewed contributions to it.");

export default function GriotAndGrits() {
  return (
    <CaseStudy
      slug="griot-and-grits"
      eyebrow="Open source · 2025 to present"
      title="Griot & Grits"
      lede={
        <>
          The public website for an AI-driven oral history project led by{" "}
          <a href="https://sherard.ai">Sherard Griffin</a>. Visitors can watch the recorded stories, read the FAQ and sign up for the newsletter.
        </>
      }
      facts={[
        { term: "My role", detail: "Co-builder, reviewer and active volunteer" },
        { term: "Stack", detail: "Next.js, TypeScript" },
        { term: "Hosting", detail: "Fly.io, deployed by GitHub Actions" },
        { term: "Live", detail: <a href="https://griotandgrits.org">griotandgrits.org</a> },
      ]}
      media={
        <figure className="shot-wide">
          <img
            src="/img/griot-home-1280.webp"
            srcSet="/img/griot-home-640.webp 640w, /img/griot-home-960.webp 960w, /img/griot-home-1280.webp 1280w"
            sizes="(max-width: 820px) 100vw, 1016px"
            width={1280}
            height={800}
            alt="Home page of griotandgrits.org on a desktop: the headline 'Welcome to the Griot and Grits Project' over the homepage video, with follow links to GitHub, YouTube and other channels."
          />
          <figcaption>Home page on desktop, with the homepage video playing behind the headline</figcaption>
        </figure>
      }
      problem={
        <p>
          When I joined, the community was just forming and needed volunteers with different skills. It needed a
          website, so I volunteered to build it and to help with event planning.
        </p>
      }
      built={
        <>
          <p>
            In February 2025 I worked with a teammate and the project lead, Sherard Griffin, on the public version of the
            site. Sherard set up the project and also worked on its text, layout and videos. My work with my teammate was
            committed from my teammate&apos;s account, so it doesn&apos;t show under my name. Together we added:
          </p>
          <ul>
            <li>The theme and visual design, including colors and imagery</li>
            <li>The homepage video and YouTube embeds for the stories</li>
            <li>The FAQ and contact sections</li>
            <li>Newsletter signup</li>
          </ul>
        </>
      }
      extra={[
        {
          heading: "Reviewing contributions",
          body: (
            <p>
              In January and February 2026 I reviewed and merged three pull requests from other contributors, including the
              move of the site&apos;s images to a content delivery network and a guide for contributing videos. I&apos;m still active in the project as a volunteer.
            </p>
          ),
        },
      ]}
      checked={
        <ul className="checks">
          <li>Live and public at griotandgrits.org</li>
          <li>Volunteer changes come in as pull requests</li>
          <li>Merges deploy automatically to Fly.io through GitHub Actions</li>
        </ul>
      }
      links={[
        { label: "Live site", href: "https://griotandgrits.org" },
        { label: "Source on GitHub", href: "https://github.com/griot-and-grits/gng-web" },
        { label: "Pull requests I reviewed", href: "https://github.com/griot-and-grits/gng-web/pulls?q=is%3Apr+reviewed-by%3Aezidav" },
      ]}
    />
  );
}
