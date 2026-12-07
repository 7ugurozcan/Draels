-- DEMO only. Review before applying; no live database migration performed.
BEGIN;
CREATE SCHEMA draels_wallet_demo;
CREATE TABLE draels_wallet_demo.users (
 id uuid PRIMARY KEY,
 username text NOT NULL UNIQUE CHECK (username ~ '^[a-z0-9_]{3,24}$'),
 mode text NOT NULL DEFAULT 'demo' CHECK (mode = 'demo'),
 created_at bigint NOT NULL CHECK (created_at >= 0),
 email_verified boolean NOT NULL DEFAULT false,
 campaign_consent boolean NOT NULL DEFAULT false
);
CREATE TABLE draels_wallet_demo.sessions (
 id uuid PRIMARY KEY,
 user_id uuid NOT NULL REFERENCES draels_wallet_demo.users(id) ON DELETE CASCADE,
 token_hash text NOT NULL UNIQUE CHECK (token_hash ~ '^[a-f0-9]{64}$'),
 mode text NOT NULL DEFAULT 'demo' CHECK (mode = 'demo'),
 created_at bigint NOT NULL CHECK (created_at >= 0),
 expires_at bigint NOT NULL CHECK (expires_at - created_at = 1800000),
 revoked_at bigint CHECK (revoked_at >= created_at)
);
CREATE INDEX sessions_user_idx ON draels_wallet_demo.sessions(user_id);
CREATE INDEX sessions_expiry_idx ON draels_wallet_demo.sessions(expires_at);
REVOKE ALL ON SCHEMA draels_wallet_demo FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA draels_wallet_demo FROM PUBLIC;
COMMIT;
