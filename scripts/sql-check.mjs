// Runs sql/*.sql in DuckDB and compares the results with the numbers the dashboard shows.
// The SQL starts from the raw CSV, not from the dashboard's data, so it is a second calculation.
// Run: npm run sql-check   (generates the synthetic CSVs first)

import { readFileSync, readdirSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { DuckDBInstance } from "@duckdb/node-api";

const db = await (await DuckDBInstance.create(":memory:")).connect();
for (const file of readdirSync("sql").filter((f) => f.endsWith(".sql")).sort()) {
  await db.run(readFileSync(`sql/${file}`, "utf8"));
}
// Counts come back as BigInt or decimals; every value here is small enough to be a plain number.
const plain = (v) => (v === null || typeof v === "string" ? v : Number(v));
const rows = async (view) =>
  (await db.runAndReadAll(`SELECT * FROM ${view}`)).getRowObjects().map((r) =>
    Object.fromEntries(Object.entries(r).map(([k, v]) => [k, plain(v)])),
  );

const dash = JSON.parse(readFileSync("content/demo/northwind.json", "utf8"));
const all = dash.scopes["All regions"];
const { periods, searchByWeek, noResultByWeek, queries } = all.friction;
const byKey = (list, key) => [...list].sort((a, b) => (a[key] < b[key] ? -1 : 1));

let failed = 0;
function report(ok, name, detail = "") {
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok ? "" : detail}`);
}
function same(name, sql, dashboard) {
  report(isDeepStrictEqual(sql, dashboard), name, `\n  SQL:       ${JSON.stringify(sql)}\n  dashboard: ${JSON.stringify(dashboard)}`);
}

console.log("Data checks");
const checks = await rows("checks");
if (!checks.length) throw new Error("no data checks ran");
for (const c of checks) report(c.problems === 0, c.check_name, `: ${c.problems} problems`);

console.log("\nSQL against the dashboard");
const [log] = await rows("cleaning_log");
same("cleaning counts", log, {
  raw_rows: dash.notes.rawRows,
  test_rows: dash.notes.testRowsRemoved,
  duplicate_rows: dash.notes.duplicatesRemoved,
  clean_rows: dash.notes.cleanRows,
  unmapped_people: dash.notes.unmappedUsers,
});
const adoption = (key) => (r) => ({ [key]: r[key], eligible: r.eligible, active: r.active, adoption_pct: r.rate });
same("adoption by role", byKey(await rows("adoption_by_role"), "role"), byKey(all.who.rows.map(adoption("role")), "role"));
same("adoption by region", byKey(await rows("adoption_by_region"), "region"), byKey(dash.regionAdoption.map(adoption("region")), "region"));
same(
  "new and returning people, 12 weeks",
  await rows("weekly_active"),
  all.summary.newReturning.map((w, i) => ({
    week: i + 1,
    active_people: all.summary.weeklyActive[i],
    new_people: w.new,
    returning_people: w.returning,
  })),
);
same(
  "searches with no results, 12 weeks",
  await rows("no_results_by_week"),
  searchByWeek.map((w, i) => ({ week: i + 1, searches: w.searches, no_results: w.noResult, no_result_pct: noResultByWeek[i] })),
);
const period = (p, people) => ["before", "after"].map((k) => ({
  period: k,
  people: people ?? p[k].people,
  searches: p[k].searches,
  no_results: p[k].noResult,
  no_result_pct: p[k].rate,
}));
const everyone = await rows("search_fix_everyone");
const samePeople = await rows("search_fix_same_people");
same("search fix, everyone", everyone, period(periods.all));
same("search fix, same people", samePeople, period(periods.same, periods.same.people));
const noPeople = (p) => period(p, 0).map(({ period, searches, no_results, no_result_pct }) => ({ period, searches, no_results, no_result_pct }));
same("search fix, without anyone's first two weeks", await rows("search_fix_settled_people"), noPeople(periods.settled));
const coverage = await rows("search_fix_by_coverage");
same("search fix, covered and other terms", coverage, [
  ...noPeople(periods.covered).map((r) => ({ terms: "covered", ...r })),
  ...noPeople(periods.notCovered).map((r) => ({ terms: "not covered", ...r })),
]);
same(
  "top failing searches",
  await rows("top_failing_searches"),
  queries.map((q) => ({
    query: q.query,
    no_results: q.before.noResult + q.after.noResult,
    before_pct: q.before.rate,
    after_pct: q.after.rate,
  })),
);

console.log("\nSearches with no results (synthetic data)");
console.table([...everyone.map((r) => ({ group: "everyone", ...r })), ...samePeople.map((r) => ({ group: "same people", ...r })), ...coverage.map(({ terms, ...r }) => ({ group: `terms ${terms}`, ...r }))]);

if (failed) {
  console.error(`sql-check: ${failed} failed`);
  process.exitCode = 1;
} else {
  console.log("sql-check: everything matches the dashboard");
}
