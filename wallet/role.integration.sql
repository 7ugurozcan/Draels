-- Disposable CI only, after role-grants.sql.
BEGIN;
SET LOCAL ROLE draels_wallet_app;
INSERT INTO draels_wallet_demo.users(id,username,created_at) VALUES ('00000000-0000-4000-8000-000000000011','role_fixture',100);
INSERT INTO draels_wallet_demo.sessions(id,user_id,token_hash,created_at,expires_at) VALUES ('00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000011',repeat('b',64),100,1800100);
UPDATE draels_wallet_demo.sessions SET revoked_at=101 WHERE id='00000000-0000-4000-8000-000000000012';
DO $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM draels_wallet_demo.sessions WHERE id='00000000-0000-4000-8000-000000000012' AND revoked_at=101) THEN RAISE EXCEPTION 'Revocation failed'; END IF;
 BEGIN
  DELETE FROM draels_wallet_demo.users WHERE username='role_fixture';
  RAISE EXCEPTION 'Delete allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN
  UPDATE draels_wallet_demo.sessions SET token_hash=repeat('c',64);
  RAISE EXCEPTION 'Token update allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN
  CREATE TABLE draels_wallet_demo.forbidden(id integer);
  RAISE EXCEPTION 'DDL allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
ROLLBACK;
