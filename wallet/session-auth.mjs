// DEMO only. Server-side lookup contract; no in-memory fallback.
import { timingSafeEqual } from 'node:crypto';
import { hashToken, isSessionActive } from './model.mjs';

// Store must return a consistent session/user snapshot by unique token hash.
// Infrastructure errors propagate; invalid credentials return null.
export async function authenticateDemoSession(store, token, now = Date.now()) {
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return null;
  const digest = hashToken(token);
  const snapshot = await store.findSessionWithUser(digest);
  if (!snapshot) return null;
  const { session, user } = snapshot;
  if (!session || !user || user.mode !== 'demo' || typeof user.id !== 'string' || !user.id || session.userId !== user.id) return null;
  if (typeof session.tokenHash !== 'string' || !/^[a-f0-9]{64}$/.test(session.tokenHash)) return null;
  if (!timingSafeEqual(Buffer.from(digest, 'hex'), Buffer.from(session.tokenHash, 'hex'))) return null;
  if (!isSessionActive(session, now)) return null;
  return { userId: user.id, sessionId: session.id, mode: 'demo' };
}
