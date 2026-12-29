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
// Searches that return nothing before the fix: other words for things people want.
const MISS_QUERIES = [
  ["EOL dates", 9],
  ["end of life", 7],
  ["price sheet", 6],
  ["sku lookup", 5],
  ["roadmap", 4],
  ["beta builds", 3],
  ["renewal terms", 2],
];
// The week 9 fix added search synonyms for these words only. "price sheet" (Partner pricing) was left out of the
// list, and "roadmap", "beta builds" and "renewal terms" have no page to point to, so those keep failing.
const SYNONYMS = { "EOL dates": "Lifecycle dates", "end of life": "Lifecycle dates", "sku lookup": "Product detail" };
// Week-to-week noise in how often people reach for those words (release notes, a campaign, a quiet week).
// Drawn from its own seeded stream so the rest of the data does not depend on it.
let noiseSeed = 123;
const noiseRand = () => ((noiseSeed = (noiseSeed * 16807) % 2147483647) - 1) / 2147483646;
const WEEK_NOISE = Array.from({ length: WEEKS }, () => 0.65 + noiseRand() * 0.7);
// How many searches one visit to Catalog search holds (a visit can hold none: the person only browsed).
const SEARCHES_PER_VISIT = [
  [0, 0.16],
  [1, 0.46],
  [2, 0.24],
  [3, 0.1],
  [4, 0.04],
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
      // Some people habitually use other words for things (EOL, price sheet); most use the product's words.
      vocab: 0.55 + rand() * 0.9,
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
          // A visit to Catalog search is one page view holding 0..n searches.
          push(u, t, page, "page_view");
          const n = weighted(SEARCHES_PER_VISIT);
          for (let q = 0; q < n; q++) {
            t += (15 + rand() * 40) * 1000;
            // People in their first two weeks reach for their own words more often; so do APAC teams.
            const novice = w - u.firstWeek < 2 ? 1.7 : 1;
            const apac = u.region === "APAC" ? 1.35 : 1;
            const missProne = rand() < Math.min(0.6, 0.15 * u.vocab * novice * apac * WEEK_NOISE[w]);
            let query, results;
            if (missProne) {
              query = weighted(MISS_QUERIES);
              const covered = w >= FIX_WEEK && SYNONYMS[query];
              // Covered words now match, apart from odd spellings; the rest still fail, unless combined with a
              // word that does match.
              const fails = covered ? rand() < 0.06 : rand() < 0.97;
              results = fails ? 0 : 1 + Math.floor(rand() * (covered ? 12 : 3));
            } else {
              query = pick(QUERIES);
              results = rand() < 0.025 ? 0 : 1 + Math.floor(rand() * 40);
            }
            push(u, t, page, "search", query, results);
            if (results > 0 && rand() < 0.66) push(u, t + 9000, page, "search_result_click", query);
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
// Quote a value that would otherwise break the row, so a search term may contain a comma.
const csvRow = (values) => values.map((v) => (/[",\r\n]/.test(v) ? `"${String(v).replaceAll('"', '""')}"` : v)).join(",");
const cols = ["event_id", "ts", "user_id", "session_id", "role", "region", "page", "event", "query", "results"];
writeFileSync("data/dataverge-events-raw.csv", [cols.join(","), ...raw.map((e) => csvRow(cols.map((c) => e[c])))].join("\n") + "\n");

// Eligible people per role and region, as an HR export would give it: counts only, no names or ids, so it cannot
// be used to look up the people whose role is missing. sql/ uses it as the base for adoption rates.
const headcount = Object.keys(ROLES).flatMap((role) =>
  REGIONS.map(([region]) => csvRow([role, region, users.filter((u) => u.role === role && u.region === region).length])),
);
writeFileSync("data/dataverge-headcount.csv", ["role,region,eligible", ...headcount].join("\n") + "\n");

// ---------- step 2: clean ----------
const notes = { rawRows: raw.length };
const isTest = (id) => /^(svc-|qa-bot)/.test(id);
let rows = raw.filter((e) => !isTest(e.user_id));
notes.testAccounts = 2;
notes.testRowsRemoved = raw.length - rows.length;
const seen = new Set();
const beforeDedup = rows.length;
rows = rows.filter((e) => {
  const key = `${e.user_id}|${e.ts}|${e.page}|${e.event}`;
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
});
notes.duplicatesRemoved = beforeDedup - rows.length;
const userById = new Map(users.map((u) => [u.id, u]));
notes.unmappedUsers = new Set(rows.filter((e) => !e.role).map((e) => e.user_id)).size;
rows = rows.map((e) => ({ ...e, role: e.role || "Unmapped", week: Math.floor((Date.parse(e.ts) - START) / (7 * DAY)) }));
notes.cleanRows = rows.length;
if (notes.rawRows - notes.testRowsRemoved - notes.duplicatesRemoved !== notes.cleanRows) throw new Error("cleaning log does not reconcile");

// ---------- step 3: model ----------
// Multiply before dividing: n / d first loses the exact half and rounds 603 / 1200 down to 50.2 instead of 50.3.
const pct = (n, d) => (d ? Math.round((n * 1000) / d) / 10 : 0);
// Text shows one decimal place (25.0%, 74.3%), except when the group behind the share is under 100
// people or events: then a whole number (25%), since a decimal would claim precision the group cannot give.
const pctText = (v, base) => (base < 100 ? `${Math.round(v)}%` : `${v.toFixed(1)}%`);
const LOW_N = 30; // role-region slices with fewer eligible people are shaded and never flagged as gaps
const GAP_AT = 30; // a page built for a role is a gap below this share of the role's eligible people
const median = (a) => {
  const s = [...a].sort((x, y) => x - y);
  return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : 0;
};
const before = (w) => w < FIX_WEEK;
// No-result rate for a set of searches: searches with zero results / searches (pooled, never an average of
// weekly rates).
const rateOf = (list) => {
  const noResult = list.filter((e) => Number(e.results) === 0).length;
  return { searches: list.length, noResult, rate: pct(noResult, list.length) };
};

function model(scope) {
  const inScope = (region) => scope === "All regions" || region === scope;
  const ev = rows.filter((e) => inScope(e.region));
  const eligibleUsers = users.filter((u) => inScope(u.region));
  const activeIds = new Set(ev.map((e) => e.user_id));
  const views = ev.filter((e) => e.event === "page_view");

  const weekUsers = Array.from({ length: WEEKS }, (_, w) => new Set(ev.filter((e) => e.week === w).map((e) => e.user_id)));
  const weeklyActive = weekUsers.map((s) => s.size);
  // New: first active week. Returning: also active in an earlier week.
  const seenBefore = new Set();
  const newReturning = weekUsers.map((s) => {
    let fresh = 0;
    for (const id of s) if (!seenBefore.has(id)) fresh++;
    for (const id of s) seenBefore.add(id);
    return { new: fresh, returning: s.size - fresh };
  });
  const sessionsPerUser = new Map();
  for (const e of ev) {
    if (!sessionsPerUser.has(e.user_id)) sessionsPerUser.set(e.user_id, new Set());
    sessionsPerUser.get(e.user_id).add(e.session_id);
  }

  // Who: adoption by role (true role for the denominator; unmapped users reported separately)
  const roleNames = Object.keys(ROLES);
  const eligibleOf = (role) => eligibleUsers.filter((u) => u.role === role).length;
  const who = roleNames.map((role) => {
    const eligible = eligibleOf(role);
    const active = [...activeIds].filter((id) => userById.get(id).rawRole === role).length;
    return { role, eligible, active, rate: pct(active, eligible), lowN: eligible < LOW_N };
  });
  const unmappedActive = [...activeIds].filter((id) => !userById.get(id).rawRole).length;

  // What: page views (a search is not a page view; a visit to Catalog search is one view however many
  // searches it holds)
  const what = PAGES.map((page) => {
    const pv = views.filter((e) => e.page === page);
    return { page, views: pv.length, users: new Set(pv.map((e) => e.user_id)).size };
  }).sort((a, b) => b.views - a.views);

  // Where: concentration (cumulative share of views, pages in descending order)
  let run = 0;
  const totalViews = what.reduce((s, p) => s + p.views, 0);
  const concentration = what.map((p) => ({ page: p.page, share: pct(p.views, totalViews), cumulative: pct((run += p.views), totalViews) }));

  // Gaps: share of each role's ELIGIBLE people who opened each page at least once (the adoption base).
  const gaps = roleNames.map((role) => {
    const eligible = eligibleOf(role);
    const lowN = eligible < LOW_N;
    const cells = PAGES.map((page) => {
      const users = new Set(views.filter((e) => e.page === page && userById.get(e.user_id)?.rawRole === role).map((e) => e.user_id)).size;
      const reach = pct(users, eligible);
      const intended = (INTENDED[page] || []).includes(role);
      return { page, users, reach, intended, gap: intended && !lowN && reach < GAP_AT };
    });
    return { role, eligible, lowN, cells };
  });

  // Friction
  const searches = ev.filter((e) => e.event === "search");
  const withResults = searches.filter((e) => Number(e.results) > 0);
  const resultClicks = ev.filter((e) => e.event === "search_result_click");
  const searchByWeek = Array.from({ length: WEEKS }, (_, w) => {
    const r = rateOf(searches.filter((e) => e.week === w));
    return { searches: r.searches, noResult: r.noResult };
  });
  const noResultByWeek = searchByWeek.map((w) => pct(w.noResult, w.searches));
  const all = { before: rateOf(searches.filter((e) => before(e.week))), after: rateOf(searches.filter((e) => !before(e.week))) };
  all.before.people = new Set(searches.filter((e) => before(e.week)).map((e) => e.user_id)).size;
  all.after.people = new Set(searches.filter((e) => !before(e.week)).map((e) => e.user_id)).size;
  // Same people: searched at least once in weeks 1-8 and at least once in weeks 9-12. Weeks 1-8 were also
  // rapid onboarding (new people use their own words), so this strips out the change in who is searching.
  const bothIds = new Set(searches.filter((e) => before(e.week)).map((e) => e.user_id));
  const afterIds = new Set(searches.filter((e) => !before(e.week)).map((e) => e.user_id));
  for (const id of [...bothIds]) if (!afterIds.has(id)) bothIds.delete(id);
  const mine = searches.filter((e) => bothIds.has(e.user_id));
  const same = { people: bothIds.size, before: rateOf(mine.filter((e) => before(e.week))), after: rateOf(mine.filter((e) => !before(e.week))) };

  // Two more ways the drop could mislead. Experience: the same people were often new in weeks 1-8 and settled by
  // weeks 9-12, so leave out everyone's first two weeks. Coverage: the fix only touched some words, so the other
  // words show what would have happened without it.
  const firstWeek = new Map();
  for (const e of ev) firstWeek.set(e.user_id, Math.min(e.week, firstWeek.get(e.user_id) ?? WEEKS));
  const split = (list) => ({ before: rateOf(list.filter((e) => before(e.week))), after: rateOf(list.filter((e) => !before(e.week))) });
  const settled = split(mine.filter((e) => e.week - firstWeek.get(e.user_id) >= 2));
  const covered = split(searches.filter((e) => SYNONYMS[e.query]));
  const notCovered = split(searches.filter((e) => !SYNONYMS[e.query]));

  // Top failing queries over the 12 weeks, each with its own no-result rate before and after the fix.
  const missCounts = {};
  for (const e of searches) if (Number(e.results) === 0) missCounts[e.query] = (missCounts[e.query] || 0) + 1;
  const queries = Object.entries(missCounts)
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
    .slice(0, 6)
    .map(([query]) => {
      const qs = searches.filter((e) => e.query === query);
      return { query, inFix: Boolean(SYNONYMS[query]), before: rateOf(qs.filter((e) => before(e.week))), after: rateOf(qs.filter((e) => !before(e.week))) };
    });
  const struggle = PAGES.filter((p) => p !== "Catalog search").map((page) => {
    const pv = ev.filter((e) => e.page === page && e.event === "page_view").length;
    const bad = ev.filter((e) => e.page === page && (e.event === "rage_click" || e.event === "dead_click")).length;
    return { page, perHundred: pct(bad, pv), views: pv };
  }).sort((a, b) => b.perHundred - a.perHundred).slice(0, 5);

  const latest = weeklyActive[WEEKS - 1];
  const summary = {
    eligible: eligibleUsers.length,
    active: activeIds.size,
    adoption: pct(activeIds.size, eligibleUsers.length),
    weeklyActive,
    newReturning,
    // Stickiness: people active in the latest week / eligible people.
    latestActiveShare: pct(latest, eligibleUsers.length),
    medianSessions: median([...sessionsPerUser.values()].map((s) => s.size)),
    searches: searches.length,
    noResultBefore: all.before.rate,
    noResultAfter: all.after.rate,
  };

  // Rank roles only where the group is big enough to read.
  const ranked = who.filter((r) => !r.lowN);
  const lowRole = [...ranked].sort((a, b) => a.rate - b.rate)[0];
  const highRole = [...ranked].sort((a, b) => b.rate - a.rate)[0];
  const skipped = who.filter((r) => r.lowN).map((r) => r.role);
  const top3 = concentration[2].cumulative;
  const gapList = gaps.flatMap((g) => g.cells.filter((c) => c.gap).map((c) => `${c.page} (${pctText(c.reach, g.eligible)} of eligible ${g.role} people)`));
  const stillFailing = queries.filter((q) => !q.inFix && q.after.searches > 0);
  const worst = struggle[0];
  const p1 = (v) => `${v.toFixed(1)}%`;
  const takeaways = [
    `${p1(summary.adoption)} of eligible people used the product at least once in the ${WEEKS} weeks; ${highRole.role} leads at ${pctText(highRole.rate, highRole.eligible)} and ${lowRole.role} trails at ${pctText(lowRole.rate, lowRole.eligible)}${skipped.length ? ` (${skipped.join(", ")} not ranked: under ${LOW_N} people here)` : ""}.`,
    `Three pages carry ${p1(top3)} of all page views: ${concentration.slice(0, 3).map((c) => c.page).join(", ")}.`,
    gapList.length
      ? `Pages built for a specific group are not reaching it: ${gapList.join("; ")}.`
      : `Every page reaches at least ${GAP_AT}% of the eligible people in the group it was built for${skipped.length ? `, where the group has ${LOW_N} or more people` : ""}.`,
    `${pctText(all.before.rate, all.before.searches)} of searches returned nothing in weeks 1 to ${FIX_WEEK} and ${pctText(all.after.rate, all.after.searches)} in weeks ${FIX_WEEK + 1} to ${WEEKS}, after search synonyms shipped in week ${FIX_WEEK + 1}. For the same ${same.people.toLocaleString("en-US")} people searching in both periods it fell from ${pctText(same.before.rate, same.before.searches)} to ${pctText(same.after.rate, same.after.searches)}, so the drop is not just new people arriving.`,
    stillFailing.length
      ? `The fix did not cover ${stillFailing.slice(0, 2).map((q) => `“${q.query}”`).join(" or ")}: ${stillFailing.slice(0, 2).map((q) => `${pctText(q.after.rate, q.after.searches)} of “${q.query}” searches`).join(" and ")} still return nothing.`
      : "Every top failing search was covered by the fix.",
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
      searchByWeek,
      noResultByWeek,
      periods: { all, same, settled, covered, notCovered },
      queries,
      struggle,
    },
  };
}

// Margin of error for the same-people drop, all regions: redraw the people 2,000 times and recompute it. People are
// redrawn, not searches, because one person's searches are alike. Its own seeded stream keeps the data unchanged.
function samePeopleDrop() {
  const perPerson = new Map();
  for (const e of rows) {
    if (e.event !== "search") continue;
    const p = perPerson.get(e.user_id) ?? [0, 0, 0, 0];
    const i = before(e.week) ? 0 : 2;
    p[i]++;
    if (Number(e.results) === 0) p[i + 1]++;
    perPerson.set(e.user_id, p);
  }
  const people = [...perPerson.values()].filter((p) => p[0] && p[2]);
  let s = 7;
  const next = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const drops = Array.from({ length: 2000 }, () => {
    const t = [0, 0, 0, 0];
    for (let k = 0; k < people.length; k++) people[Math.floor(next() * people.length)].forEach((v, i) => (t[i] += v));
    return (t[1] / t[0] - t[3] / t[2]) * 100;
  }).sort((a, b) => a - b);
  return { low: Math.round(drops[49] * 10) / 10, high: Math.round(drops[1949] * 10) / 10 };
}

const scopes = ["All regions", "Americas", "EMEA", "APAC"];
const regionAdoption = REGIONS.map(([region]) => {
  const eligible = users.filter((u) => u.region === region).length;
  const active = new Set(rows.filter((e) => e.region === region).map((e) => e.user_id)).size;
  return { region, eligible, active, rate: pct(active, eligible) };
});
const modelled = Object.fromEntries(scopes.map((s) => [s, model(s)]));

// Recommended actions: written from the all-regions numbers, one owner and one next check each.
const CHECK_WEEK = 16;
const checkDate = new Date(START + (CHECK_WEEK - 1) * 7 * DAY).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const A = modelled["All regions"];
const cell = (role, page) => {
  const g = A.gaps.find((x) => x.role === role);
  return { ...g.cells.find((c) => c.page === page), eligible: g.eligible };
};
const lifeSupport = cell("Support", "Lifecycle dates");
const failing = A.friction.queries.filter((q) => !q.inFix).slice(0, 2);
const failingAfter = failing.reduce((n, q) => n + q.after.noResult, 0);
const vc = A.friction.struggle.find((p) => p.page === "Version compare");
const fin = A.who.rows.find((r) => r.role === "Finance");
const apac = regionAdoption.find((r) => r.region === "APAC");
const actions = [
  {
    finding: `Lifecycle dates was built for Support, but only ${pctText(lifeSupport.reach, lifeSupport.eligible)} of eligible Support people (${lifeSupport.users} of ${lifeSupport.eligible}) opened it.`,
    action: "Link Lifecycle dates from the Support ticket templates and cover it in Support onboarding.",
    owner: "Support enablement lead",
    check: `Re-measure in week ${CHECK_WEEK} (from ${checkDate}): at least ${GAP_AT}% of eligible Support people.`,
  },
  {
    finding: `${failing.map((q) => `“${q.query}”`).join(" and ")} were not in the week ${FIX_WEEK + 1} synonyms and still fail: ${failingAfter} searches with no results in weeks ${FIX_WEEK + 1} to ${WEEKS}.`,
    action: `Add “${failing[0].query}” as a synonym for ${failing[0].query === "price sheet" ? "Partner pricing" : "the page it means"}, and decide whether “${failing[1].query}” needs a page or a pointer.`,
    owner: "Search product owner",
    check: `Re-measure in week ${CHECK_WEEK}: no-result rate for these searches, same-people view alongside.`,
  },
  {
    finding: `Version compare has ${vc.perHundred.toFixed(1)} frustrated clicks per 100 views, the most of any page.`,
    action: "Test Version compare with five regular users and fix the control they keep clicking.",
    owner: "Product designer for Version compare",
    check: `Re-measure in week ${CHECK_WEEK}: frustrated clicks per 100 views.`,
  },
  {
    finding: `Finance adoption is ${pctText(fin.rate, fin.eligible)} (${fin.active} of ${fin.eligible}) and APAC is ${pctText(apac.rate, apac.eligible)} (${apac.active} of ${apac.eligible}), the lowest role and region.`,
    action: "Run a short onboarding session for Finance and for APAC teams, starting from the pages built for them.",
    owner: "Customer enablement manager",
    check: `Re-measure in week ${CHECK_WEEK}: adoption for Finance and APAC.`,
  },
];

const out = {
  product: "DataVerge product",
  synthetic: true,
  asOf: new Date(START + WEEKS * 7 * DAY - DAY).toISOString().slice(0, 10),
  source: "product event log export",
  refresh: "refreshed manually",
  weeks: Array.from({ length: WEEKS }, (_, w) => weekStart(w)),
  fixWeek: FIX_WEEK,
  lowN: LOW_N,
  gapAt: GAP_AT,
  checkWeek: CHECK_WEEK,
  synonyms: Object.keys(SYNONYMS),
  pages: PAGES,
  notes,
  regionAdoption,
  samePeopleDrop: samePeopleDrop(),
  actions,
  scopes: modelled,
};
mkdirSync("content/demo", { recursive: true });
writeFileSync("content/demo/northwind.json", JSON.stringify(out, null, 1) + "\n");
console.log(`demo-data: ${notes.rawRows} raw rows -> ${notes.cleanRows} clean rows (${notes.duplicatesRemoved} duplicates, ${notes.testRowsRemoved} test-account rows removed, ${notes.unmappedUsers} unmapped users)`);
