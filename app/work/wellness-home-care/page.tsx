import type { Metadata } from "next";
import { pageMeta } from "@/lib/meta";
import CaseStudy from "@/components/CaseStudy";

export const metadata: Metadata = pageMeta("/work/wellness-home-care/", "Wellness Home Care Services", "Website for a licensed Raleigh home care agency, built and written by David Ogbonnaya and hosted on Netlify.");

export default function WellnessHomeCare() {
  return (
    <CaseStudy
      slug="wellness-home-care"
      eyebrow="Small business website · 2026"
      title="Wellness Home Care Services"
      lede="A licensed home care agency in Raleigh needed a website that explains its services, shows the area it serves, recruits caregivers, and turns visitors into calls and inquiries."
      facts={[
        { term: "My role", detail: "Built it and wrote all the content" },
        { term: "Stack", detail: "HTML, CSS, JavaScript" },
        { term: "Hosting", detail: "Netlify" },
        { term: "Search", detail: "Google Search Console" },
        { term: "Live", detail: <a href="https://wellnesshomecare.org">wellnesshomecare.org</a> },
      ]}
      media={
        <div className="shots">
          <figure>
            <img
              src="/img/wellness-home-1280.webp"
              srcSet="/img/wellness-home-640.webp 640w, /img/wellness-home-960.webp 960w, /img/wellness-home-1280.webp 1280w"
              sizes="(max-width: 820px) 100vw, 800px"
              width={1280}
              height={800}
              alt="Home page of wellnesshomecare.org on a desktop: the headline 'Professional, affordable, 24-hour care in your own home', two buttons to request an assessment or call, and a photo of a caregiver with a client."
            />
            <figcaption>Home page on desktop</figcaption>
          </figure>
          <figure>
            <img
              src="/img/wellness-home-phone.webp"
              width={390}
              height={700}
              loading="lazy"
              alt="The same home page on a phone, with the headline, contact buttons and menu stacked in one column."
            />
            <figcaption>Home page on a phone</figcaption>
          </figure>
        </div>
      }
      problem={
        <p>
          The agency had no website, so people searching on Google couldn&apos;t find it, and it had no quick way to
          show families and caregivers that it was there. It needed a site that ranks in search, explains its services
          and gets people to call.
        </p>
      }
      built={
        <p>
          I built the site and wrote every page of it: a static site in HTML, CSS and a little JavaScript, covering home, services, about,
          service area, careers, contact, privacy and terms, with a thank-you page and a custom not-found page. It runs on
          Netlify on the agency&apos;s own domain, with security headers, redirects and Google Search Console.
        </p>
      }
      checked={
        <>
          <p>I ran these checks against the live site on December 22, 2026.</p>
          <ul className="checks">
            <li>
              Lighthouse scores of 100 for accessibility, best practices and SEO on the home and contact pages, on phone
              and desktop
            </li>
            <li>Performance of 99 to 100 on the home and contact pages, on phone and desktop</li>
            <li>Every page&apos;s canonical address matches the clean URL in the menu</li>
            <li>Every page loads with no console errors, no broken links and no broken images</li>
            <li>Every image has alt text, and every page has one main heading, a title and a description</li>
            <li>Layouts checked on phone, tablet and desktop</li>
            <li>Security headers in place: content security policy, HTTPS only, and no embedding in other sites</li>
            <li>The contact form requires a name and phone number and includes spam protection</li>
          </ul>
        </>
      }
      links={[{ label: "Live site", href: "https://wellnesshomecare.org" }]}
      linksNote={<p className="case-links-note">The code is in a private repository.</p>}
    />
  );
}
