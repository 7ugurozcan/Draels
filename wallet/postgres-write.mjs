import { createDemoUser, issueDemoSession } from './model.mjs';
// Internal DEMO fixture service only; never expose as an unauthenticated login endpoint.
export function createDemoWriter(client) {
 if (typeof client?.query !== 'function') throw new TypeError('Query client required');
 return {
  async registerFixture(username, now = Date.now()) {
   const user = createDemoUser(username, now);
   const {token, record:s} = issueDemoSession(user, now);
   // One atomic PostgreSQL statement: either both rows exist or neither does.
   const result = await client.query(
    'WITH new_user AS (INSERT INTO draels_wallet_demo.users (id,username,mode,created_at) VALUES ($1,$2,$3,$4) RETURNING id) INSERT INTO draels_wallet_demo.sessions (id,user_id,token_hash,mode,created_at,expires_at) SELECT $5,id,$6,$3,$4,$7 FROM new_user RETURNING id',
    [user.id,user.username,'demo',now,s.id,s.tokenHash,s.expiresAt]);
   if (result.rowCount !== 1) throw new Error('Unexpected registration result');
   return {user,token,sessionId:s.id,expiresAt:s.expiresAt};
  },
  // Caller must supply identity from verified server-side authentication.
  async revokeOwnedSession(identity, now = Date.now()) {
   if (identity?.mode !== 'demo' || typeof identity.userId !== 'string' || typeof identity.sessionId !== 'string' || !Number.isSafeInteger(now) || now < 0) throw new TypeError('Invalid identity or time');
   const result = await client.query(
    'UPDATE draels_wallet_demo.sessions SET revoked_at = COALESCE(revoked_at,$1) WHERE id = $2 AND user_id = $3 AND mode = $4 AND created_at <= $1 RETURNING id',
    [now,identity.sessionId,identity.userId,'demo']);
   return result.rowCount === 1;
  }
 };
}
