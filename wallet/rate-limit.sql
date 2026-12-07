-- Dedicated DEMO database only. Fixed-window quotas; no raw client identifiers.
BEGIN;
CREATE TABLE draels_wallet_demo.rate_limits (
 scope text NOT NULL CHECK (scope IN ('login','challenge')),
 key_hash text NOT NULL CHECK (key_hash ~ '^[a-f0-9]{64}$'),
 window_start bigint NOT NULL CHECK (window_start >= 0 AND window_start % 60000 = 0),
 hits integer NOT NULL CHECK (hits BETWEEN 1 AND 10),
 PRIMARY KEY(scope,key_hash,window_start)
);
CREATE INDEX rate_limits_expiry_idx ON draels_wallet_demo.rate_limits(window_start);
REVOKE ALL ON draels_wallet_demo.rate_limits FROM PUBLIC;
COMMIT;
