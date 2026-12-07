import test from 'node:test';
import assert from 'node:assert/strict';
import { createDemoUser, normalizeUsername, issueDemoSession, hashToken, isSessionActive, revokeSession, SESSION_TTL_MS } from './model.mjs';
test('username normalization and invalid inputs', () => {
  assert.equal(normalizeUsername('Demo_123'), 'demo_123');
  for (const value of ['', 'ab', 'a b', 'a/b', null, 'a'.repeat(25)]) assert.throws(() => normalizeUsername(value));
});
test('demo defaults and opaque tokens', () => {
  const user = createDemoUser('Demo_123', 100);
  assert.equal(user.mode, 'demo');
  assert.equal(user.emailVerified, false);
  assert.equal(user.campaignConsent, false);
  const a = issueDemoSession(user, 100), b = issueDemoSession(user, 100);
  assert.notEqual(a.token, b.token);
  assert.equal(a.record.tokenHash, hashToken(a.token));
  assert.equal(a.record.userId, user.id);
  assert.ok(!JSON.stringify(a.record).includes(a.token));
  assert.throws(() => issueDemoSession({id:'x',mode:'live'}, 100));
  assert.throws(() => hashToken('bad'));
});
test('expiry, future sessions and revocation', () => {
  const {record} = issueDemoSession(createDemoUser('demo', 100), 100);
  assert.equal(isSessionActive(record, 99), false);
  assert.equal(isSessionActive(record, 100), true);
  assert.equal(isSessionActive(record, 100 + SESSION_TTL_MS - 1), true);
  assert.equal(isSessionActive(record, 100 + SESSION_TTL_MS), false);
  const revoked = revokeSession(record, 101);
  assert.equal(isSessionActive(revoked, 101), false);
  assert.equal(revokeSession(revoked, 102).revokedAt, 101);
  assert.equal(isSessionActive({...record, mode:'live'}, 100), false);
  assert.throws(() => createDemoUser('demo', NaN));
});
