# The usage dashboard analysis, in SQL

These queries rebuild the main numbers behind the [usage dashboard demo](https://ezidav.github.io/demos/usage-dashboard/)
from its raw event log. **All of the data is synthetic.** The dashboard itself is fed by
[`scripts/demo-data.mjs`](../scripts/demo-data.mjs); this SQL is a second, separate calculation that checks it.

| File | Question |
|---|---|
| [`01_clean.sql`](01_clean.sql) | Which rows can we trust, and what was removed? |
| [`02_adoption.sql`](02_adoption.sql) | Who uses the product, and do they come back? |
| [`03_search_fix.sql`](03_search_fix.sql) | Did a smaller share of searches come back empty after the week 9 fix? |
| [`04_checks.sql`](04_checks.sql) | Is the cleaned data safe to use? |

## Run it

```bash
npm ci
npm run sql-check
```

The search fix effect was built into the data on purpose, so there is a known right answer for the analysis to find.

The command generates the data, runs the four files in [DuckDB](https://duckdb.org), prints the main results, and fails if a
data check finds a problem or a number differs from the dashboard.

It covers the "All regions" view: cleaning counts, adoption by role and region, weekly new and returning people, and
the search fix. It does not cover page views, the Gaps heatmap, frustrated clicks or the single-region filters.
