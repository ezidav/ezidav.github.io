import type { NextConfig } from "next";

// Static export for GitHub Pages (user site ezidav.github.io, served from the root).
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
