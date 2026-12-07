-- Apply after schema.sql in an isolated DEMO database.
BEGIN;
CREATE TABLE draels_wallet_demo.challenges (
 nonce text PRIMARY KEY CHECK (nonce ~ '^[a-f0-9]{64}$'),
 address text NOT NULL CHECK (address ~ '^[1-9A-HJ-NP-Za-km-z]{32,44}$'),
 origin text NOT NULL CHECK (origin LIKE 'https://%'),
 issued_at bigint NOT NULL CHECK (issued_at >= 0),
 expires_at bigint NOT NULL CHECK (expires_at - issued_at = 300000),
 consumed_at bigint CHECK (consumed_at >= issued_at AND consumed_at < expires_at)
);
CREATE INDEX challenges_expiry_idx ON draels_wallet_demo.challenges(expires_at);
REVOKE ALL ON draels_wallet_demo.challenges FROM PUBLIC;
COMMIT;
