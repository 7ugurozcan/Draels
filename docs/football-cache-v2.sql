-- Proposed isolated sports cache v2; NOT applied.
-- Separate from historical football_cache to avoid incompatible schema assumptions.
CREATE TABLE public.football_cache_v2 (
  cache_key text PRIMARY KEY CHECK (length(cache_key) BETWEEN 1 AND 256),
  payload jsonb NOT NULL,
  stored_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
REVOKE ALL ON TABLE public.football_cache_v2 FROM PUBLIC;
-- Grant SELECT, INSERT, UPDATE only to the verified dedicated sports runtime role.
-- No automatic polling, no provider credentials, no wallet dependencies.
