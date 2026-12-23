import type { Metadata } from "next";
import { site } from "@/content/site";

// Per-page share metadata. Child openGraph replaces the layout's (shallow merge), so every page
// sets its own URL, title, description and image; the canonical link points at the same URL.
export function pageMeta(path: string, title: string, description: string, type: "website" | "article" = "website"): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type,
      url: path,
      siteName: site.name,
      title: `${title} | ${site.name}`,
      description,
      images: [{ url: "/img/og.jpg", width: 1200, height: 630, alt: `${site.name}, Business Systems Analyst: automation, analytics and AI measurement` }],
    },
  };
}
