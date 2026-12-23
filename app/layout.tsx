import BackToTop from "@/components/BackToTop";
import InPageLinks from "@/components/InPageLinks";
import type { Metadata } from "next";
import { Hanken_Grotesk } from "next/font/google";
import "./globals.css";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { site } from "@/content/site";

// Downloaded at build time and served from this site: no request to Google at runtime.
const hanken = Hanken_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} | Systems, Automation & AI Measurement`,
    template: `%s | ${site.name}`,
  },
  description: site.description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: site.url,
    siteName: site.name,
    title: `${site.name} | Systems, Automation & AI Measurement`,
    description: site.description,
    images: [{ url: "/img/og.jpg", width: 1200, height: 630, alt: `${site.name}, Business Systems Analyst: automation, analytics and AI measurement` }],
  },
  // Google Search Console ownership check (public by design; it only proves the site is David's).
  verification: { google: "-dYdOET0l9lU1Bna4_4TXXbibS5bS6jL3IPn5MCCYtU" },
};

// GitHub Pages cannot send security headers, so the policy ships as a meta tag in the production
// build only (the dev server needs eval and a websocket). Next's inline bootstrap scripts need
// 'unsafe-inline'; the policy still blocks scripts, data and forms going to other sites.
const isProd = process.env.NODE_ENV === "production";
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join("; ");

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={hanken.variable}>
      {isProd && (
        <head>
          <meta httpEquiv="Content-Security-Policy" content={csp} />
          <meta name="referrer" content="strict-origin-when-cross-origin" />
        </head>
      )}
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" tabIndex={-1}>{children}</main>
        <SiteFooter />
        <BackToTop />
        <InPageLinks />
      </body>
    </html>
  );
}
