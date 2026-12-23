import type { MetadataRoute } from "next";
import { projects, site, writing } from "@/content/site";

export const dynamic = "force-static";

// Every public page. Built from the content file, so a new case study or essay is listed automatically.
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "/",
    "/experience/",
    ...projects.map((p) => `/work/${p.slug}/`),
    ...projects.filter((p) => p.demo).map((p) => p.demo as string),
    ...writing.map((w) => `/writing/${w.slug}/`),
  ];
  return paths.map((path) => ({ url: `${site.url}${path}` }));
}
