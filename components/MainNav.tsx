"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Marks the current section with aria-current="page". Every route is static, so the pathname
// is known at build time and the exported HTML already carries the right attribute.
export default function MainNav({ resume }: { resume: { href: string; label: string } | null }) {
  const path = (usePathname() || "/").replace(/\/+$/, "") || "/";
  const inWork = path.startsWith("/work") || path.startsWith("/demos");
  const inExperience = path.startsWith("/experience");

  return (
    <nav className="nav" aria-label="Main">
      <Link href="/#work" aria-current={inWork ? "page" : undefined}>
        Work
      </Link>
      <Link href="/experience/" aria-current={inExperience ? "page" : undefined}>
        Experience
      </Link>
      <Link href="/#contact">Contact</Link>
      {resume && (
        <a className="nav-resume" href={resume.href}>
          {resume.label}
        </a>
      )}
    </nav>
  );
}
