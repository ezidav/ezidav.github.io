// Synthetic data for the usage dashboard demo. EVERYTHING HERE IS INVENTED:
// the people, roles, regions, pages, queries, events and counts.
// The demo product is labelled "DataVerge" (David's own company, DataVerge Solutions LLC) only as a name.
// Nothing is drawn from DataVerge, from any employer, or from any real usage data.
//
// Step 1 (generate) writes a raw event log with realistic problems planted in it:
//   duplicate events, two automated test accounts (a load-test service and a CI bot), and users
//   whose role could not be matched.
// Step 2 (clean) removes or labels those problems and records what it did.
// Step 3 (model) aggregates the clean events into the JSON the dashboard reads.
//
// Run: npm run demo-data   (seeded, so the output is identical on every run)

import { mkdirSync, writeFileSync } from "node:fs";

// ---------- seeded random ----------
let seed = 20260105;
function rand() {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
function weighted(entries) {
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let r = rand() * total;
  for (const [k, w] of entries) if ((r -= w) <= 0) return k;
  return entries[entries.length - 1][0];
}

// ---------- the invented world ----------
const WEEKS = 12;
const START = Date.UTC(2026, 0, 5); // Monday 5 Jan 2026 (fictional period)
const DAY = 86400000;
const weekStart = (w) => new Date(START + w * 7 * DAY).toISOString().slice(0, 10);
const FIX_WEEK = 8; // index of week 9: search synonyms shipped

const ROLES = {
  Engineering: { eligible: 420, adopt: 0.58, intensity: 0.55 },
  Product: { eligible: 140, adopt: 0.84, intensity: 0.7 },
  Support: { eligible: 260, adopt: 0.72, intensity: 0.65 },
  Sales: { eligible: 220, adopt: 0.38, intensity: 0.4 },
  Marketing: { eligible: 80, adopt: 0.5, intensity: 0.35 },
  Finance: { eligible: 80, adopt: 0.26, intensity: 0.3 },
};
const REGIONS = [
  ["Americas", 0.55, 1.0],
  ["EMEA", 0.3, 0.95],
  ["APAC", 0.15, 0.72],
];
const PAGES = [
  "Catalog search",
  "Product detail",
  "Release calendar",
  "Version compare",
  "Docs download",
  "Lifecycle dates",
  "Partner pricing",
  "API keys",
  "Saved lists",
  "Admin settings",
];
// How strongly each role is drawn to each page (relative weights).
const AFFINITY = {
  Engineering: [30, 22, 10, 14, 14, 3, 0.3, 6, 0.4, 0.6],
  Product: [24, 22, 20, 10, 6, 8, 1, 1, 0.6, 2],
  Support: [34, 26, 6, 10, 12, 0.35, 0.3, 0.5, 0.4, 0.2],
  Sales: [36, 30, 4, 2, 6, 6, 0.35, 0.1, 0.3, 0.1],
  Marketing: [30, 30, 16, 2, 8, 4, 2, 0.1, 0.3, 0.1],
  Finance: [28, 22, 4, 2, 4, 10, 16, 0.1, 0.2, 0.3],
};
// Who each page was built for: used to flag adoption gaps.
const INTENDED = {
  "Lifecycle dates": ["Support", "Sales"],
  "Partner pricing": ["Sales"],
  "API keys": ["Engineering"],
  "Release calendar": ["Product", "Engineering"],
  "Saved lists": ["Support"],
};
const QUERIES = ["install guide", "release notes", "compatibility", "pricing", "datasheet", "support policy", "download", "api limits", "migration", "security advisory"];
const MISS_QUERIES = [
  ["EOL dates", 9],
  ["end of life", 7],
  ["price sheet", 6],
  ["sku lookup", 5],
  ["roadmap", 4],
  ["beta builds", 3],
  ["renewal terms", 2],
];

// ---------- step 1: generate raw events ----------
const users = [];
let uid = 0;
for (const [role, r] of Object.entries(ROLES)) {
  for (let i = 0; i < r.eligible; i++) {
    const [region, , regionFactor] = weighted(REGIONS.map((x) => [x, x[1]]));
    uid++;
    users.push({
      id: `u${String(uid).padStart(4, "0")}`,
      role,
      region,
      // 6% of users could not be matched to a role in the directory: the raw log has no role for them.
      rawRole: rand() < 0.06 ? "" : role,
      active: rand() < r.adopt * regionFactor,
      firstWeek: Math.floor(Math.pow(rand(), 1.7) * 10),
      intensity: r.intensity * (0.6 + rand() * 0.8),
    });
  }
}

const raw = [];
let eid = 0;
let sid = 0;
function push(u, t, page, event, query = "", results = "") {
  eid++;
  raw.push({ event_id: `e${eid}`, ts: new Date(t).toISOString(), user_id: u.id, session_id: `s${sid}`, role: u.rawRole, region: u.region, page, event, query, results });
}

for (const u of users) {
  if (!u.active) continue;
  for (let w = u.firstWeek; w < WEEKS; w++) {
    const holiday = w === 6 ? 0.55 : 1;
    if (rand() > u.intensity * holiday) continue;
    const sessions = 1 + Math.floor(rand() * 2.4);
    for (let s = 0; s < sessions; s++) {
      sid++;
      let t = START + w * 7 * DAY + Math.floor(rand() * 5) * DAY + (8 + rand() * 9) * 3600000;
      const steps = 3 + Math.floor(rand() * 6);
      for (let k = 0; k < steps; k++) {
        t += (20 + rand() * 200) * 1000;
        const page = weighted(PAGES.map((p, i) => [p, AFFINITY[u.role][i]]));
        if (page === "Catalog search") {
          const missRate = (w >= FIX_WEEK ? 0.09 : 0.22) + (u.region === "APAC" && w < FIX_WEEK ? 0.08 : 0);
          if (rand() < missRate) {
            push(u, t, page, "search", weighted(MISS_QUERIES), 0);
          } else {
            push(u, t, page, "search", pick(QUERIES), 1 + Math.floor(rand() * 40));
            if (rand() < 0.68) push(u, t + 9000, page, "search_result_click");
          }
        } else {
          push(u, t, page, "page_view");
          if (page === "Version compare" && rand() < 0.14) push(u, t + 4000, page, "rage_click");
          else if (page === "Release calendar" && rand() < 0.09) push(u, t + 3000, page, "dead_click");
          else if (rand() < 0.01) push(u, t + 3000, page, "rage_click");
        }
      }
    }
  }
}
// Planted problem: two automated test accounts (a load-test service and a CI bot) hammering the product.
for (const botId of ["svc-loadtest-01", "qa-bot-ci"]) {
  const bot = { id: botId, rawRole: "Engineering", region: "Americas" };
  for (let i = 0; i < 1400; i++) {
    sid++;
    push(bot, START + Math.floor(rand() * WEEKS * 7) * DAY + rand() * DAY, pick(PAGES.slice(0, 5)), "page_view");
  }
}
// Planted problem: 3% of events logged twice (same user, time, page and event; new id).
for (const e of raw.slice()) if (rand() < 0.03) raw.push({ ...e, event_id: `e${++eid}` });
raw.sort((a, b) => (a.ts < b.ts ? -1 : 1));

mkdirSync("data", { recursive: true });
const cols = ["event_id", "ts", "user_id", "session_id", "role", "region", "page", "event", "query", "results"];
writeFileSync("data/dataverge-events-raw.csv", [cols.join(","), ...raw.map((e) => cols.map((c) => e[c]).join(","))].join("\n") + "\n");

// ---------- step 2: clean ----------
const notes = { rawRows: raw.length };
const isTest = (id) => /^(svc-|qa-bot)/.test(id);
let rows = raw.filter((e) => !isTest(e.user_id));
notes.testAccounts = 2;
notes.testRowsRemoved = raw.length - rows.length;
const seen = new Set();
const before = rows.length;
rows = rows.filter((e) => {
  const key = `${e.user_id}|${e.ts}|${e.page}|${e.event}`;
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
});
notes.duplicatesRemoved = before - rows.length;
const userById = new Map(users.map((u) => [u.id, u]));
notes.unmappedUsers = new Set(rows.filter((e) => !e.role).map((e) => e.user_id)).size;
rows = rows.map((e) => ({ ...e, role: e.role || "Unmapped", week: Math.floor((Date.parse(e.ts) - START) / (7 * DAY)) }));
notes.cleanRows = rows.length;
if (notes.rawRows - notes.testRowsRemoved - notes.duplicatesRemoved !== notes.cleanRows) throw new Error("cleaning log does not reconcile");

// ---------- step 3: model ----------
const pct = (n, d) => (d ? Math.round((n / d) * 1000) / 10 : 0);
// Text always shows one decimal place, so 25 reads "25.0%" next to "74.3%".
const p1 = (n) => `${n.toFixed(1)}%`;
const median = (a) => {
  const s = [...a].sort((x, y) => x - y);
  return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : 0;
};

function model(scope) {
  const inScope = (region) => scope === "All regions" || region === scope;
  const ev = rows.filter((e) => inScope(e.region));
  const eligibleUsers = users.filter((u) => inScope(u.region));
  const activeIds = new Set(ev.map((e) => e.user_id));
  const views = ev.filter((e) => e.event === "page_view" || e.event === "search");

  const weeklyActive = Array.from({ length: WEEKS }, (_, w) => new Set(ev.filter((e) => e.week === w).map((e) => e.user_id)).size);
  const sessionsPerUser = new Map();
  for (const e of ev) {
    if (!sessionsPerUser.has(e.user_id)) sessionsPerUser.set(e.user_id, new Set());
    sessionsPerUser.get(e.user_id).add(e.session_id);
  }

  // Who: adoption by role (true role for the denominator; unmapped users reported separately)
  const roleNames = Object.keys(ROLES);
  const who = roleNames.map((role) => {
    const eligible = eligibleUsers.filter((u) => u.role === role).length;
    const active = [...activeIds].filter((id) => userById.get(id).rawRole === role).length;
    return { role, eligible, active, rate: pct(active, eligible) };
  });
  const unmappedActive = [...activeIds].filter((id) => !userById.get(id).rawRole).length;

  // What: page use
  const what = PAGES.map((page) => {
    const pv = views.filter((e) => e.page === page);
    return { page, views: pv.length, users: new Set(pv.map((e) => e.user_id)).size };
  }).sort((a, b) => b.views - a.views);

  // Where: concentration (cumulative share of views, pages in descending order)
  let run = 0;
  const totalViews = what.reduce((s, p) => s + p.views, 0);
  const concentration = what.map((p) => ({ page: p.page, share: pct(p.views, totalViews), cumulative: pct((run += p.views), totalViews) }));

  // Gaps: share of each role's active users who used each page at least once
  const gaps = roleNames.map((role) => {
    const roleActive = [...activeIds].filter((id) => userById.get(id).rawRole === role);
    const cells = PAGES.map((page) => {
      const usedBy = new Set(ev.filter((e) => e.page === page && userById.get(e.user_id)?.rawRole === role).map((e) => e.user_id)).size;
      const reach = pct(usedBy, roleActive.length);
      const intended = (INTENDED[page] || []).includes(role);
      return { page, reach, intended, gap: intended && reach < 30 };
    });
    return { role, cells };
  });

  // Friction
  const searches = ev.filter((e) => e.event === "search");
  const withResults = searches.filter((e) => Number(e.results) > 0);
  const resultClicks = ev.filter((e) => e.event === "search_result_click");
  const noResultByWeek = Array.from({ length: WEEKS }, (_, w) => {
    const s = searches.filter((e) => e.week === w);
    return pct(s.filter((e) => Number(e.results) === 0).length, s.length);
  });
  const missCounts = {};
  for (const e of searches) if (Number(e.results) === 0) missCounts[e.query] = (missCounts[e.query] || 0) + 1;
  const topMisses = Object.entries(missCounts).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([query, count]) => ({ query, count }));
  const struggle = PAGES.filter((p) => p !== "Catalog search").map((page) => {
    const pv = ev.filter((e) => e.page === page && e.event === "page_view").length;
    const bad = ev.filter((e) => e.page === page && (e.event === "rage_click" || e.event === "dead_click")).length;
    return { page, perHundred: pv ? Math.round((bad / pv) * 1000) / 10 : 0, views: pv };
  }).sort((a, b) => b.perHundred - a.perHundred).slice(0, 5);

  const beforeFix = noResultByWeek.slice(0, FIX_WEEK);
  const afterFix = noResultByWeek.slice(FIX_WEEK);
  const avg = (a) => Math.round((a.reduce((s, x) => s + x, 0) / a.length) * 10) / 10;

  const summary = {
    eligible: eligibleUsers.length,
    active: activeIds.size,
    adoption: pct(activeIds.size, eligibleUsers.length),
    weeklyActive,
    medianSessions: median([...sessionsPerUser.values()].map((s) => s.size)),
    searches: searches.length,
    noResultBefore: avg(beforeFix),
    noResultAfter: avg(afterFix),
  };

  const lowRole = [...who].sort((a, b) => a.rate - b.rate)[0];
  const highRole = [...who].sort((a, b) => b.rate - a.rate)[0];
  const top3 = concentration[2].cumulative;
  const gapList = gaps.flatMap((g) => g.cells.filter((c) => c.gap).map((c) => `${c.page} (${g.role}, ${p1(c.reach)})`));
  const worst = struggle[0];
  const takeaways = [
    `${p1(summary.adoption)} of eligible people used the product at least once in the ${WEEKS} weeks; ${highRole.role} leads at ${p1(highRole.rate)} and ${lowRole.role} trails at ${p1(lowRole.rate)}.`,
    `Three pages carry ${p1(top3)} of all views: ${concentration.slice(0, 3).map((c) => c.page).join(", ")}.`,
    gapList.length
      ? `Pages built for a specific group are not reaching it: ${gapList.slice(0, 3).join("; ")}.`
      : "Every page reaches at least 30% of the group it was built for.",
    `Searches with no results averaged ${p1(summary.noResultBefore)} in weeks 1 to ${FIX_WEEK} and ${p1(summary.noResultAfter)} in weeks ${FIX_WEEK + 1} to ${WEEKS}, after search synonyms shipped in week ${FIX_WEEK + 1}.`,
    `${worst.page} has the most frustrated clicks: ${worst.perHundred.toFixed(1)} per 100 views.`,
  ];

  return {
    scope,
    summary,
    takeaways,
    who: { rows: who, unmappedActive },
    what,
    concentration,
    gaps,
    friction: {
      funnel: [
        { stage: "Searches", value: searches.length },
        { stage: "Returned results", value: withResults.length },
        { stage: "Result clicked", value: resultClicks.length },
      ],
      noResultByWeek,
      topMisses,
      struggle,
    },
  };
}

const scopes = ["All regions", "Americas", "EMEA", "APAC"];
const regionAdoption = REGIONS.map(([region]) => {
  const eligible = users.filter((u) => u.region === region).length;
  const active = new Set(rows.filter((e) => e.region === region).map((e) => e.user_id)).size;
  return { region, eligible, active, rate: pct(active, eligible) };
});

const out = {
  product: "DataVerge product",
  synthetic: true,
  weeks: Array.from({ length: WEEKS }, (_, w) => weekStart(w)),
  fixWeek: FIX_WEEK,
  pages: PAGES,
  notes,
  regionAdoption,
  scopes: Object.fromEntries(scopes.map((s) => [s, model(s)])),
};
mkdirSync("content/demo", { recursive: true });
writeFileSync("content/demo/northwind.json", JSON.stringify(out, null, 1) + "\n");
console.log(`demo-data: ${notes.rawRows} raw rows -> ${notes.cleanRows} clean rows (${notes.duplicatesRemoved} duplicates, ${notes.testRowsRemoved} test-account rows removed, ${notes.unmappedUsers} unmapped users)`);
