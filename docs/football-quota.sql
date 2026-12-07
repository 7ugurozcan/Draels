-- Proposed durable quota schema; not provisioned or connected.
-- Execute only in an approved private Draels database.
CREATE TABLE football_quota (
  bucket text PRIMARY KEY,
  used integer NOT NULL CHECK (used >= 0)
);
CREATE FUNCTION reserve_football_request(initial_scope boolean)
RETURNS boolean LANGUAGE plpgsql AS $$
DECLARE
  day_key text := 'day:' || to_char(clock_timestamp() AT TIME ZONE 'UTC','YYYY-MM-DD');
  minute_key text := 'minute:' || to_char(clock_timestamp() AT TIME ZONE 'UTC','YYYY-MM-DD HH24:MI');
BEGIN
  -- Serialize reservations across all workers; transaction releases lock.
  PERFORM pg_advisory_xact_lock(728410, 1);
  IF COALESCE((SELECT used FROM football_quota WHERE bucket=day_key),0)>=100
     OR COALESCE((SELECT used FROM football_quota WHERE bucket=minute_key),0)>=10
     OR (initial_scope AND COALESCE((SELECT used FROM football_quota WHERE bucket='initial'),0)>=30)
  THEN RETURN false; END IF;
  INSERT INTO football_quota VALUES (day_key,1),(minute_key,1)
    ON CONFLICT (bucket) DO UPDATE SET used=football_quota.used+1;
  IF initial_scope THEN
    INSERT INTO football_quota VALUES ('initial',1)
      ON CONFLICT (bucket) DO UPDATE SET used=football_quota.used+1;
  END IF;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION reserve_football_request(boolean) FROM PUBLIC;
REVOKE ALL ON TABLE football_quota FROM PUBLIC;
