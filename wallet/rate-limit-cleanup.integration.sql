-- psql integration fixture, disposable wallet_ci only.
\set ON_ERROR_STOP on
INSERT INTO draels_wallet_demo.rate_limits(scope,key_hash,window_start,hits)
VALUES ('login',repeat('a',64),floor(extract(epoch FROM statement_timestamp())/60)::bigint*60000-172800000,1),
('login',repeat('b',64),floor(extract(epoch FROM statement_timestamp())/60)::bigint*60000,1);
\ir rate-limit-cleanup.sql
DO $$
BEGIN
 IF EXISTS(SELECT 1 FROM draels_wallet_demo.rate_limits WHERE key_hash=repeat('a',64)) THEN RAISE EXCEPTION 'Expired fixture retained'; END IF;
 IF NOT EXISTS(SELECT 1 FROM draels_wallet_demo.rate_limits WHERE key_hash=repeat('b',64)) THEN RAISE EXCEPTION 'Fresh fixture deleted'; END IF;
END $$;
DELETE FROM draels_wallet_demo.rate_limits WHERE key_hash=repeat('b',64);
