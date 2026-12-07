-- Draft only; apply after private sports database schema review.
CREATE TABLE public.football_cache_lease (
 cache_key text PRIMARY KEY CHECK (length(cache_key) BETWEEN 1 AND 256),
 owner_token uuid NOT NULL,
 expires_at timestamptz NOT NULL
);
REVOKE ALL ON TABLE public.football_cache_lease FROM PUBLIC;
-- Acquisition: INSERT ... ON CONFLICT (cache_key) DO UPDATE
-- SET owner_token=EXCLUDED.owner_token, expires_at=EXCLUDED.expires_at
-- WHERE football_cache_lease.expires_at <= clock_timestamp()
-- RETURNING owner_token.
-- Release and cache publication must check owner_token; expired owners
-- must not overwrite a newer owner's payload. Publication must be atomic.
