import test from 'node:test';
import assert from 'node:assert/strict';
import { createPostgresDemoStore } from './postgres-store.mjs';
const digest = 'a'.repeat(64);
test('parameterized lookup and bigint mapping', async () => {
 const store = createPostgresDemoStore({query: async (sql, params) => {
  assert.match(sql, /\$1/); assert.deepEqual(params,[digest,'demo']);
  assert.ok(!sql.includes(digest));
  return {rows:[{id:'s',user_id:'u',uid:'u',mode:'demo',user_mode:'demo',token_hash:digest,created_at:'0',expires_at:'1800000',revoked_at:null}]};
 }});
 const result = await store.findSessionWithUser(digest);
 assert.equal(result.session.expiresAt,1800000); assert.equal(result.user.id,'u');
});
test('missing session returns null', async () => {
 assert.equal(await createPostgresDemoStore({query:async()=>({rows:[]})}).findSessionWithUser(digest),null);
});
test('invalid digest never queries', async () => {
 await assert.rejects(createPostgresDemoStore({query:async()=>assert.fail('queried')}).findSessionWithUser('invalid'),TypeError);
});
test('database errors propagate', async () => {
 await assert.rejects(createPostgresDemoStore({query:async()=>{throw new Error('offline')}}).findSessionWithUser(digest),/offline/);
});
