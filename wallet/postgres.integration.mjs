import test from 'node:test';
import assert from 'node:assert/strict';
import pg from 'pg';
import {createDemoWriter} from './postgres-write.mjs';
import {createPostgresDemoStore} from './postgres-store.mjs';
import {authenticateDemoSession} from './session-auth.mjs';
test('disposable CI database: register, authenticate, reject duplicate, revoke', async()=>{
 if(process.env.GITHUB_ACTIONS !== 'true' || process.env.WALLET_CI !== '1') throw new Error('CI only');
 const client=new pg.Client({host:'127.0.0.1',port:5432,user:'wallet_ci',database:'wallet_ci',password:process.env.PGPASSWORD});
 await client.connect();
 try {
  await client.query('BEGIN');
  const writer=createDemoWriter(client), store=createPostgresDemoStore(client);
  const now=1000;
  const fixture=await writer.registerFixture('integration_user',now);
  const identity=await authenticateDemoSession(store,fixture.token,now);
  assert.equal(identity.userId,fixture.user.id);
  assert.equal(await authenticateDemoSession(store,fixture.token,fixture.expiresAt),null);
  await client.query('SAVEPOINT duplicate_test');
  await assert.rejects(writer.registerFixture('integration_user',now),{code:'23505'});
  await client.query('ROLLBACK TO SAVEPOINT duplicate_test');
  assert.equal(await writer.revokeOwnedSession({...identity,userId:'00000000-0000-4000-8000-000000000099'},now),false);
  assert.equal(await writer.revokeOwnedSession(identity,now),true);
  assert.equal(await authenticateDemoSession(store,fixture.token,now),null);
 } finally {try {await client.query('ROLLBACK')} finally {await client.end()}}
});
