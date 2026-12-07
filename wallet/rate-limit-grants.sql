-- Apply after role-grants.sql and rate-limit.sql in dedicated DEMO database.
BEGIN;
DO $$
BEGIN
 IF current_database() NOT IN ('wallet_ci','draels_wallet_demo') THEN RAISE EXCEPTION 'Wrong database'; END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='draels_wallet_app' AND rolcanlogin AND NOT rolsuper AND NOT rolcreatedb AND NOT rolcreaterole AND NOT rolreplication AND NOT rolbypassrls) THEN RAISE EXCEPTION 'Unsafe application role'; END IF;
 IF EXISTS (SELECT 1 FROM pg_auth_members m JOIN pg_roles r ON r.oid=m.member WHERE r.rolname='draels_wallet_app') THEN RAISE EXCEPTION 'Unexpected role membership'; END IF;
END $$;
REVOKE ALL ON draels_wallet_demo.rate_limits FROM PUBLIC,draels_wallet_app;
GRANT SELECT, INSERT ON draels_wallet_demo.rate_limits TO draels_wallet_app;
GRANT UPDATE (hits) ON draels_wallet_demo.rate_limits TO draels_wallet_app;
COMMIT;
