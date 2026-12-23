import type { Metadata } from "next";
import { pageMeta } from "@/lib/meta";
import Link from "next/link";
import Dashboard from "@/components/demo/Dashboard";
import data from "@/content/demo/northwind.json";
import "./demo-fixes.css";

export const metadata: Metadata = pageMeta(
  "/demos/usage-dashboard/",
  "Usage dashboard demo (synthetic data)",
  "A usage analytics dashboard for a demo product labelled DataVerge. Its people, events and every number are synthetic. Built by David Ogbonnaya.",
);

export default function UsageDashboardDemo() {
  return (
    <>
      <div className="wrap">
        <div className="demo-banner" role="note">
          <strong>Synthetic demo data.</strong> The product&apos;s people, events and every number on this page are invented.{" "}
          {/* No prefetch: prefetching the case study preloads its screenshot here, where it is never shown. */}
          <Link href="/work/usage-dashboard/" prefetch={false}>
            How it was built
          </Link>
        </div>
      </div>
      <div className="demo-stage">
        <div className="aurora" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <div className="wrap">
          <header className="demo-head">
            <p className="eyebrow">Demo · usage analytics</p>
            <h1>DataVerge product usage</h1>
            <p className="lede">
              Who uses the product, what they use, where use is concentrated, which groups it misses, and where people
              struggle. Hover or tap a chart for details, or open its table.
            </p>
          </header>
          <Dashboard data={data} />
        </div>
      </div>
    </>
  );
}
