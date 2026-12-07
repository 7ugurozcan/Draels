# Dedicated DEMO database gate

No live funds, production database or shared sports database. Provision a separate instance/project with database draels_wallet_demo, independent owner and non-owner login draels_wallet_app. Do not reuse production credentials.

Administrator: revoke public CONNECT and TEMP on the dedicated database, grant CONNECT only to approved roles; revoke public access to public schema; apply schema.sql and role-grants.sql after reviewing ownership. Ensure the application login has no access to other application databases, no elevated memberships and no ownership. Verify provider project/instance identity independently; database name alone is insufficient.

Run isolation.sql using the actual application login over verified TLS. Run allowed and denied operations in disposable CI first. Store connection URL only as a sensitive branch-scoped Preview variable; keep WALLET_DEMO_ENABLED disabled until deployment protection and isolation are verified. Never log URL or password. No migration or provisioning is performed by this document.

Rollback: disable the Preview flag, remove branch-scoped credentials and revoke login access. Do not delete shared resources.
