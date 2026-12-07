-- Run as the application login in an approved dedicated DEMO database.
-- Read-only preflight; does not prove physical instance isolation.
BEGIN READ ONLY;
DO $$
BEGIN
 IF current_database() <> 'draels_wallet_demo' OR current_user <> 'draels_wallet_app' OR session_user <> current_user THEN RAISE EXCEPTION 'Unexpected database or login'; END IF;
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname=current_user AND (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls)) THEN RAISE EXCEPTION 'Elevated login'; END IF;
 IF EXISTS (SELECT 1 FROM pg_auth_members m JOIN pg_roles r ON r.oid=m.member WHERE r.rolname=current_user) THEN RAISE EXCEPTION 'Unexpected membership'; END IF;
 IF has_database_privilege(current_user,current_database(),'CREATE') OR has_schema_privilege(current_user,'draels_wallet_demo','CREATE') THEN RAISE EXCEPTION 'Unexpected create privilege'; END IF;
 IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname NOT LIKE 'pg_%' AND nspname <> 'information_schema' AND nspname <> 'draels_wallet_demo' AND (has_schema_privilege(current_user,oid,'USAGE') OR has_schema_privilege(current_user,oid,'CREATE'))) THEN RAISE EXCEPTION 'Unexpected accessible schema'; END IF;
 IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace JOIN pg_roles r ON r.oid=c.relowner WHERE n.nspname='draels_wallet_demo' AND r.rolname=current_user) THEN RAISE EXCEPTION 'Application owns objects'; END IF;
END $$;
ROLLBACK;
