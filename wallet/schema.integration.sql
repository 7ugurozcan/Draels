-- Run only against disposable CI database after schema.sql.
BEGIN;
INSERT INTO draels_wallet_demo.users(id,username,created_at) VALUES ('00000000-0000-4000-8000-000000000001','fixture_user',100);
INSERT INTO draels_wallet_demo.sessions(id,user_id,token_hash,created_at,expires_at) VALUES ('00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000001',repeat('a',64),100,1800100);
DO $$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM draels_wallet_demo.users WHERE username='fixture_user' AND mode='demo' AND NOT campaign_consent AND NOT email_verified) THEN RAISE EXCEPTION 'defaults failed'; END IF;
 BEGIN
  INSERT INTO draels_wallet_demo.users(id,username,created_at) VALUES ('00000000-0000-4000-8000-000000000003','fixture_user',100);
  RAISE EXCEPTION 'duplicate accepted';
 EXCEPTION WHEN unique_violation THEN NULL; END;
 BEGIN
  UPDATE draels_wallet_demo.sessions SET expires_at=101;
  RAISE EXCEPTION 'invalid expiry accepted';
 EXCEPTION WHEN check_violation THEN NULL; END;
 BEGIN
  UPDATE draels_wallet_demo.users SET mode='live';
  RAISE EXCEPTION 'live mode accepted';
 EXCEPTION WHEN check_violation THEN NULL; END;
END $$;
DELETE FROM draels_wallet_demo.users WHERE username='fixture_user';
DO $$ BEGIN IF EXISTS (SELECT 1 FROM draels_wallet_demo.sessions) THEN RAISE EXCEPTION 'cascade failed'; END IF; END $$;
ROLLBACK;
