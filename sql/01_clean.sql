-- 01: Clean the raw event log.
-- Question: which rows can we trust, and what did we remove?
-- All data is synthetic. Run from the repository root, after: npm run demo-data

-- Types are set by hand. The timestamps are UTC, and a plain TIMESTAMP keeps
-- them in UTC, so the week a row falls in does not depend on who runs this.
CREATE OR REPLACE TABLE raw_events AS
SELECT *
FROM read_csv(
  'data/dataverge-events-raw.csv',
  header = true,
  columns = {
    event_id: 'VARCHAR', ts: 'TIMESTAMP', user_id: 'VARCHAR',
    session_id: 'VARCHAR', role: 'VARCHAR', region: 'VARCHAR',
    page: 'VARCHAR', event: 'VARCHAR', query: 'VARCHAR', results: 'INTEGER'
  }
);

-- Eligible people per role and region: the base for every adoption rate.
-- The event log cannot give this, because it only lists people who showed up.
CREATE OR REPLACE TABLE headcount AS
SELECT *
FROM read_csv(
  'data/dataverge-headcount.csv',
  header = true,
  columns = { role: 'VARCHAR', region: 'VARCHAR', eligible: 'INTEGER' }
);

-- Label every row first and delete nothing, so each removal can be counted.
CREATE OR REPLACE TABLE labelled_events AS
SELECT
  *,
  -- Automated accounts: a load-test service and a CI bot.
  user_id LIKE 'svc-%' OR user_id LIKE 'qa-bot%' AS is_test,
  -- The same person, time, page and event is one action logged twice.
  -- The copies differ only in event_id, so keep the first and drop the rest.
  ROW_NUMBER() OVER (
    PARTITION BY user_id, ts, page, event
    -- Ids are text ('e9', 'e10'), so sort by the number to get the earliest.
    ORDER BY CAST(SUBSTR(event_id, 2) AS INTEGER)
  ) AS copy_number
FROM raw_events;

CREATE OR REPLACE TABLE clean_events AS
SELECT
  event_id, ts, user_id, session_id, region, page, event, query, results,
  -- Keep people with no matched role, under a clear label. Dropping them
  -- would make the role rates look more complete than the data is.
  COALESCE(role, 'Unmapped') AS role,
  -- Week 1 starts on Monday 5 January 2026.
  -- FLOOR, not //, which would put the days just before the start in week 1.
  CAST(FLOOR(
    date_diff('day', DATE '2026-01-05', CAST(ts AS DATE)) / 7.0
  ) AS INTEGER) + 1 AS week
FROM labelled_events
WHERE NOT is_test
  AND copy_number = 1;

-- What was removed. Test rows are counted first, so no row is counted twice.
CREATE OR REPLACE VIEW cleaning_log AS
SELECT
  COUNT(*) AS raw_rows,
  COUNT(*) FILTER (WHERE is_test) AS test_rows,
  COUNT(*) FILTER (WHERE NOT is_test AND copy_number > 1) AS duplicate_rows,
  (SELECT COUNT(*) FROM clean_events) AS clean_rows,
  (SELECT COUNT(DISTINCT user_id) FROM clean_events WHERE role = 'Unmapped')
    AS unmapped_people
FROM labelled_events;
