import { existsSync } from "node:fs";
import { join } from "node:path";

// One place decides whether the public resume ships. Server-only (reads the file system at build time).
export const resumeHref = "/David_Ogbonnaya_Resume.pdf";
export const resumeLabel = "Resume (PDF)";
export const hasResume = existsSync(join(process.cwd(), "public", resumeHref));
