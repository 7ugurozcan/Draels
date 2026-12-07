-- Maintenance only: run as dedicated schema owner, never application login.
-- Retain completed windows for 24 hours; no scheduled job is installed here.
BEGIN;
DO $$
BEGIN
 IF current_database() NOT IN ('wallet_ci','draels_wallet_demo') THEN RAISE EXCEPTION 'Wrong database'; END IF;
 IF current_user='draels_wallet_app' OR session_user='draels_wallet_app' THEN RAISE EXCEPTION 'Maintenance role required'; END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_namespace WHERE nspname='draels_wallet_demo' AND nspowner=(SELECT oid FROM pg_roles WHERE rolname=current_user)) THEN RAISE EXCEPTION 'Schema owner required'; END IF;
END $$;
DELETE FROM draels_wallet_demo.rate_limits
 WHERE window_start < (floor(extract(epoch FROM statement_timestamp()) / 60)::bigint * 60000)-86400000;
COMMIT;
