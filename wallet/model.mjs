// DEMO only. Pure model; no persistence, authentication endpoint or funds.
import { randomBytes, randomUUID, createHash } from 'node:crypto';
export const SESSION_TTL_MS = 30 * 60 * 1000;
export function normalizeUsername(value) {
  if (typeof value !== 'string' || !/^[a-zA-Z0-9_]{3,24}$/.test(value)) throw new TypeError('Invalid username');
  return value.toLowerCase();
}
function validTime(now) {
  if (!Number.isSafeInteger(now) || now < 0 || now > Number.MAX_SAFE_INTEGER - SESSION_TTL_MS) throw new TypeError('Invalid time');
}
export function createDemoUser(username, now = Date.now()) {
  validTime(now);
  return { id: randomUUID(), username: normalizeUsername(username), mode: 'demo', createdAt: now, emailVerified: false, campaignConsent: false };
}
export function hashToken(token) {
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) throw new TypeError('Invalid token');
  return createHash('sha256').update(token).digest('hex');
}
export function issueDemoSession(user, now = Date.now()) {
  validTime(now);
  if (!user || user.mode !== 'demo' || typeof user.id !== 'string' || !user.id) throw new TypeError('Invalid demo user');
  const token = randomBytes(32).toString('hex');
  return { token, record: { id: randomUUID(), userId: user.id, tokenHash: hashToken(token), createdAt: now, expiresAt: now + SESSION_TTL_MS, revokedAt: null, mode: 'demo' } };
}
export function isSessionActive(record, now = Date.now()) {
  validTime(now);
  return !!record && record.mode === 'demo' && record.revokedAt === null && Number.isSafeInteger(record.createdAt) && Number.isSafeInteger(record.expiresAt) && record.expiresAt - record.createdAt === SESSION_TTL_MS && now >= record.createdAt && now < record.expiresAt;
}
export function revokeSession(record, now = Date.now()) {
  validTime(now);
  if (!record || record.mode !== 'demo' || now < record.createdAt) throw new TypeError('Invalid session');
  return { ...record, revokedAt: record.revokedAt ?? now };
}
