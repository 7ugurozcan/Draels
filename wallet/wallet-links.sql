-- DEMO identity links only; no custody or transactions.
BEGIN;
CREATE TABLE draels_wallet_demo.wallet_links (
 chain text NOT NULL CHECK (chain = 'solana'),
 address text NOT NULL CHECK (address ~ '^[1-9A-HJ-NP-Za-km-z]{32,44}$'),
 user_id uuid NOT NULL REFERENCES draels_wallet_demo.users(id),
 created_at bigint NOT NULL CHECK (created_at >= 0),
 PRIMARY KEY (chain,address)
);
CREATE INDEX wallet_links_user_idx ON draels_wallet_demo.wallet_links(user_id);
REVOKE ALL ON draels_wallet_demo.wallet_links FROM PUBLIC;
COMMIT;
