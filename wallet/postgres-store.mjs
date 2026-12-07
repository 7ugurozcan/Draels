// DEMO only. Inject a PostgreSQL-compatible query client; no connection or credentials here.
export function createPostgresDemoStore(client) {
  if (typeof client?.query !== 'function') throw new TypeError('Query client required');
  return {
    async findSessionWithUser(digest) {
      if (typeof digest !== 'string' || !/^[a-f0-9]{64}$/.test(digest)) throw new TypeError('Invalid digest');
      const { rows } = await client.query(
        'SELECT s.id, s.user_id, s.token_hash, s.created_at, s.expires_at, s.revoked_at, s.mode, u.id AS uid, u.mode AS user_mode FROM draels_wallet_demo.sessions s JOIN draels_wallet_demo.users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.mode = $2 AND u.mode = $2',
        [digest, 'demo']);
      if (rows.length === 0) return null;
      if (rows.length !== 1) throw new Error('Unexpected session count');
      const r = rows[0];
      const time = v => { if (v === null || !/^[0-9]+$/.test(String(v))) throw new Error('Invalid stored time'); const n = Number(v); if (!Number.isSafeInteger(n)) throw new Error('Invalid stored time'); return n; };
      return { session: { id:r.id, userId:r.user_id, tokenHash:r.token_hash, mode:r.mode, createdAt:time(r.created_at), expiresAt:time(r.expires_at), revokedAt:r.revoked_at === null ? null : time(r.revoked_at) }, user:{id:r.uid,mode:r.user_mode} };
    }
  };
}
