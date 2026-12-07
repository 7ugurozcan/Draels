import test from 'node:test';
import assert from 'node:assert/strict';
import { createDemoUser, issueDemoSession, SESSION_TTL_MS } from './model.mjs';
import { authenticateDemoSession } from './session-auth.mjs';
const user = createDemoUser('fixture', 100);
const {token, record: session} = issueDemoSession(user, 100);
const store = snapshot => ({findSessionWithUser: async () => snapshot});
test('valid token returns only demo identity', async () => {
  assert.deepEqual(await authenticateDemoSession(store({user,session}),token,100), {userId:user.id,sessionId:session.id,mode:'demo'});
});
test('invalid, missing, mismatched and inactive sessions fail closed', async () => {
  assert.equal(await authenticateDemoSession({},'bad',100),null);
  assert.equal(await authenticateDemoSession(store(null),token,100),null);
  for (const snapshot of [
    {user,session:{...session,tokenHash:'0'.repeat(64)}},
    {user,session:{...session,revokedAt:100}},
    {user,session:{...session,userId:'other'}},
    {user:{...user,mode:'live'},session},
  ]) assert.equal(await authenticateDemoSession(store(snapshot),token,100),null);
  assert.equal(await authenticateDemoSession(store({user,session}),token,99),null);
  assert.equal(await authenticateDemoSession(store({user,session}),token,100+SESSION_TTL_MS),null);
});
test('storage failure never authenticates', async () => {
  await assert.rejects(authenticateDemoSession({findSessionWithUser:async()=>{throw new Error('unavailable')}},token,100),/unavailable/);
});
