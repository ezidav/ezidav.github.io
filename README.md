# ezidav.github.io

Personal portfolio of David Ogbonnaya, Business Systems Analyst in Raleigh, NC.
Live at **https://ezidav.github.io**.

## What's here

- Case studies: a usage analytics dashboard (synthetic data), the Griot & Grits website and a small business website
- A live demo dashboard built from a synthetic event log (`/demos/usage-dashboard/`)
- An essay on All Things AI 2026
- Experience timeline, public contributions and resume

## Stack

Next.js (App Router, static export), React, TypeScript and plain CSS. Deployed to GitHub Pages by
GitHub Actions (`.github/workflows/deploy.yml`).

## Run it locally

```bash
npm ci
npm run dev          # http://localhost:3000
npm run build        # static site in out/
```

`npm run sql-check` recalculates the dashboard's main numbers in SQL (see [`sql/`](sql/)) and fails if they differ.
The site is not published when that check fails.

`npm run demo-data` regenerates the synthetic dashboard data in `content/demo/`. Every number in the
demo is invented; no real company or user data is used anywhere in this repository.
