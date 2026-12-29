-- 03: Did the search fix work?
-- Search synonyms shipped in week 9. Compare weeks 1 to 8 with weeks 9 to 12.
-- The comparisons below rule out other explanations one at a time.
-- The data is invented and the effect was built in, so this tests the method.

CREATE OR REPLACE VIEW searches AS
SELECT
  user_id,
  week,
  query,
  -- 1 or 0, so SUM() counts the searches that found nothing.
  CASE WHEN results = 0 THEN 1 ELSE 0 END AS found_nothing,
  CASE WHEN week < 9 THEN 'before' ELSE 'after' END AS period
FROM clean_events
WHERE event = 'search';

-- Every rate is total misses / total searches. Averaging the weekly rates
-- would let a quiet week count as much as a busy one.
CREATE OR REPLACE VIEW no_results_by_week AS
SELECT
  week,
  COUNT(*) AS searches,
  SUM(found_nothing) AS no_results,
  ROUND(100.0 * SUM(found_nothing) / COUNT(*), 1) AS no_result_pct
FROM searches
GROUP BY week
ORDER BY week;

CREATE OR REPLACE VIEW search_fix_everyone AS
SELECT
  period,
  COUNT(DISTINCT user_id) AS people,
  COUNT(*) AS searches,
  SUM(found_nothing) AS no_results,
  ROUND(100.0 * SUM(found_nothing) / COUNT(*), 1) AS no_result_pct
FROM searches
GROUP BY period
ORDER BY period DESC;

-- Many people were new in weeks 1 to 8, and new people search in their own
-- words. The drop could just mean the mix of people changed. So compare only
-- the people who searched in both periods.
CREATE OR REPLACE VIEW search_fix_same_people AS
WITH searched_in_both AS (
  SELECT user_id
  FROM searches
  GROUP BY user_id
  HAVING COUNT(DISTINCT period) = 2
)
SELECT
  period,
  COUNT(DISTINCT user_id) AS people,
  COUNT(*) AS searches,
  SUM(found_nothing) AS no_results,
  ROUND(100.0 * SUM(found_nothing)
    / COUNT(*), 1) AS no_result_pct
FROM searches
JOIN searched_in_both USING (user_id)
GROUP BY period
ORDER BY period DESC;

-- The same people also gained experience: many were new before the fix and
-- settled after it. So leave out everyone's first two weeks with the product.
CREATE OR REPLACE VIEW search_fix_settled_people AS
WITH searched_in_both AS (
  SELECT user_id
  FROM searches
  GROUP BY user_id
  HAVING COUNT(DISTINCT period) = 2
),
first_weeks AS (
  SELECT user_id, MIN(week) AS first_week
  FROM clean_events
  GROUP BY user_id
)
SELECT
  period,
  COUNT(*) AS searches,
  SUM(found_nothing) AS no_results,
  ROUND(100.0 * SUM(found_nothing) / COUNT(*), 1) AS no_result_pct
FROM searches
JOIN searched_in_both USING (user_id)
JOIN first_weeks USING (user_id)
WHERE week - first_week >= 2
GROUP BY period
ORDER BY period DESC;

-- The strongest test. The fix added synonyms for three search terms only.
-- If it worked, those terms should improve and all the others should not.
CREATE OR REPLACE VIEW search_fix_by_coverage AS
SELECT
  CASE
    WHEN query IN (
      'EOL dates',
      'end of life',
      'sku lookup'
    ) THEN 'covered'
    ELSE 'not covered'
  END AS terms,
  period,
  COUNT(*) AS searches,
  SUM(found_nothing) AS no_results,
  ROUND(100.0 * SUM(found_nothing)
    / COUNT(*), 1) AS no_result_pct
FROM searches
GROUP BY terms, period
ORDER BY terms, period DESC;

-- The six searches that failed most, before and after. Words the fix covered
-- should drop. Words it did not cover should stay high.
CREATE OR REPLACE VIEW top_failing_searches AS
SELECT
  query,
  SUM(found_nothing) AS no_results,
  ROUND(100.0 * SUM(found_nothing) FILTER (WHERE period = 'before')
    / NULLIF(COUNT(*) FILTER (WHERE period = 'before'), 0), 1) AS before_pct,
  ROUND(100.0 * SUM(found_nothing) FILTER (WHERE period = 'after')
    / NULLIF(COUNT(*) FILTER (WHERE period = 'after'), 0), 1) AS after_pct
FROM searches
GROUP BY query
ORDER BY no_results DESC, query
LIMIT 6;
