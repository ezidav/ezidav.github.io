-- 04: Data quality checks.
-- Each row counts the problems one check found. Every count should be 0.

CREATE OR REPLACE VIEW checks AS
SELECT 'raw minus removed rows equals clean rows' AS check_name,
  ABS(raw_rows - test_rows - duplicate_rows - clean_rows) AS problems
FROM cleaning_log

UNION ALL
SELECT 'no duplicate actions left', COUNT(*)
FROM (
  SELECT 1
  FROM clean_events
  GROUP BY user_id, ts, page, event
  HAVING COUNT(*) > 1
)

UNION ALL
SELECT 'no test accounts left', COUNT(*)
FROM clean_events
WHERE user_id LIKE 'svc-%' OR user_id LIKE 'qa-bot%'

-- If this fails, "duplicates" may include real, separate actions.
UNION ALL
SELECT 'removed duplicates match the row that was kept', COUNT(*)
FROM labelled_events AS d
JOIN labelled_events AS k
  ON  k.user_id = d.user_id AND k.ts = d.ts
  AND k.page = d.page AND k.event = d.event
  AND k.copy_number = 1
WHERE d.copy_number > 1
  AND NOT d.is_test
  AND (d.session_id, d.query, d.results)
      IS DISTINCT FROM (k.session_id, k.query, k.results)

UNION ALL
SELECT 'every event falls in weeks 1 to 12', COUNT(*)
FROM clean_events
WHERE week IS NULL OR week NOT BETWEEN 1 AND 12

UNION ALL
SELECT 'every search has a result count', COUNT(*)
FROM clean_events
WHERE event = 'search' AND results IS NULL

-- A person with two roles or regions would be counted twice in the rates.
UNION ALL
SELECT 'each person has one role and one region', COUNT(*)
FROM (
  SELECT user_id
  FROM clean_events
  GROUP BY user_id
  HAVING COUNT(DISTINCT role) > 1 OR COUNT(DISTINCT region) > 1
)

UNION ALL
SELECT 'every role and region has a headcount', COUNT(*)
FROM (
  SELECT DISTINCT role, region FROM clean_events WHERE role <> 'Unmapped'
) AS seen
LEFT JOIN headcount AS h USING (role, region)
WHERE h.eligible IS NULL;
