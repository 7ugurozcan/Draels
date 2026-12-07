-- Review and execute only in a dedicated disposable or approved DEMO database.
-- Administrator must provision the login separately; no password in source.
BEGIN;
DO $$
BEGIN
 IF current_database() NOT IN ('draels_wallet_demo','wallet_ci') THEN RAISE EXCEPTION 'Wrong database'; END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='draels_wallet_app' AND NOT rolsuper AND NOT rolcreatedb AND NOT rolcreaterole AND NOT rolreplication AND NOT rolbypassrls AND rolcanlogin) THEN RAISE EXCEPTION 'Unsafe or missing application role'; END IF;
 IF EXISTS (SELECT 1 FROM pg_auth_members m JOIN pg_roles r ON r.oid=m.member WHERE r.rolname='draels_wallet_app') THEN RAISE EXCEPTION 'Unexpected role membership'; END IF;
END $$;
REVOKE ALL ON SCHEMA draels_wallet_demo FROM draels_wallet_app;
REVOKE ALL ON ALL TABLES IN SCHEMA draels_wallet_demo FROM draels_wallet_app;
GRANT USAGE ON SCHEMA draels_wallet_demo TO draels_wallet_app;
GRANT SELECT, INSERT ON draels_wallet_demo.users TO draels_wallet_app;
GRANT SELECT, INSERT ON draels_wallet_demo.sessions TO draels_wallet_app;
GRANT UPDATE (revoked_at) ON draels_wallet_demo.sessions TO draels_wallet_app;
COMMIT;
