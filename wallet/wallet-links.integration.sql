-- Disposable CI only; schema constraints, not an authentication endpoint.
BEGIN;
INSERT INTO draels_wallet_demo.users(id,username,created_at) VALUES
 ('10000000-0000-4000-8000-000000000001','link_fixture_a',1),
 ('10000000-0000-4000-8000-000000000002','link_fixture_b',1);
INSERT INTO draels_wallet_demo.wallet_links(chain,address,user_id,created_at)
 VALUES ('solana',repeat('1',32),'10000000-0000-4000-8000-000000000001',1);
DO $$
BEGIN
 BEGIN
  INSERT INTO draels_wallet_demo.wallet_links VALUES ('solana',repeat('1',32),'10000000-0000-4000-8000-000000000002',1);
  RAISE EXCEPTION 'Duplicate wallet accepted';
 EXCEPTION WHEN unique_violation THEN NULL;
 END;
 BEGIN
  INSERT INTO draels_wallet_demo.wallet_links VALUES ('solana',repeat('2',32),'10000000-0000-4000-8000-000000000003',1);
  RAISE EXCEPTION 'Orphan wallet accepted';
 EXCEPTION WHEN foreign_key_violation THEN NULL;
 END;
 BEGIN
  INSERT INTO draels_wallet_demo.wallet_links VALUES ('other',repeat('2',32),'10000000-0000-4000-8000-000000000001',1);
  RAISE EXCEPTION 'Unsupported chain accepted';
 EXCEPTION WHEN check_violation THEN NULL;
 END;
END $$;
ROLLBACK;
