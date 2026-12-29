-- 02: Adoption.
-- Question: who uses the product, and do they come back?
-- "Active" means at least one event in the 12 weeks, after cleaning.

-- Start from headcount and LEFT JOIN activity, so a role nobody used
-- would show as 0% instead of disappearing from the result.
-- Active people with no matched role are in no row here, so each role's rate
-- is slightly understated. cleaning_log.unmapped_people says how many.
CREATE OR REPLACE VIEW adoption_by_role AS
WITH eligible AS (
  SELECT role, SUM(eligible) AS eligible
  FROM headcount
  GROUP BY role
),
active AS (
  SELECT role, COUNT(DISTINCT user_id) AS active
  FROM clean_events
  GROUP BY role
)
SELECT
  e.role,
  e.eligible,
  COALESCE(a.active, 0) AS active,
  ROUND(100.0 * COALESCE(a.active, 0) / e.eligible, 1) AS adoption_pct
FROM eligible AS e
LEFT JOIN active AS a ON a.role = e.role
ORDER BY adoption_pct DESC;

-- Unmapped people have a region, so they do count here.
CREATE OR REPLACE VIEW adoption_by_region AS
WITH eligible AS (
  SELECT region, SUM(eligible) AS eligible
  FROM headcount
  GROUP BY region
),
active AS (
  SELECT region, COUNT(DISTINCT user_id) AS active
  FROM clean_events
  GROUP BY region
)
SELECT
  e.region,
  e.eligible,
  COALESCE(a.active, 0) AS active,
  ROUND(100.0 * COALESCE(a.active, 0) / e.eligible, 1) AS adoption_pct
FROM eligible AS e
LEFT JOIN active AS a ON a.region = e.region
ORDER BY adoption_pct DESC;

-- New: this is the person's first active week. Returning: they were active before.
CREATE OR REPLACE VIEW weekly_active AS
WITH person_weeks AS (
  SELECT DISTINCT user_id, week
  FROM clean_events
),
with_first_week AS (
  SELECT
    user_id,
    week,
    MIN(week) OVER (PARTITION BY user_id) AS first_week
  FROM person_weeks
)
SELECT
  week,
  COUNT(*) AS active_people,
  COUNT(*) FILTER (WHERE week = first_week) AS new_people,
  COUNT(*) FILTER (WHERE week > first_week) AS returning_people
FROM with_first_week
GROUP BY week
ORDER BY week;
