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

import {createSessionHandler} from './session-handler.mjs';
import {createWalletHttpAdapter} from './http-adapter.mjs';
import {sessionCookie} from './session-cookie.mjs';
test('HTTP session and logout through real PostgreSQL',async()=>{
 if(process.env.GITHUB_ACTIONS!=='true'||process.env.WALLET_CI!=='1') throw new Error('CI only');
 const client=new pg.Client({host:'127.0.0.1',port:5432,user:'wallet_ci',database:'wallet_ci',password:process.env.PGPASSWORD});
 await client.connect();
 try{
  await client.query('BEGIN');
  const writer=createDemoWriter(client),store=createPostgresDemoStore(client),now=1000,origin='https://demo.example';
  const fixture=await writer.registerFixture('http_fixture',now);
  const cookie=sessionCookie(fixture.token).split(';')[0];
  const handle=createSessionHandler({writer,store,expectedOrigin:origin,clock:()=>now});
  const respond=createWalletHttpAdapter({handle,env:{VERCEL_ENV:'preview',WALLET_DEMO_ENABLED:'1'}});
  const get=()=>new Request(origin+'/session',{headers:{cookie}});
  const post=o=>new Request(origin+'/logout',{method:'POST',headers:{cookie,origin:o,'content-type':'application/json','sec-fetch-site':'same-origin'}});
  const first=await respond(get(),'session');
  assert.equal(first.status,200);assert.equal(first.headers.get('cache-control'),'no-store');
  assert.deepEqual(await first.json(),{ok:true,userId:fixture.user.id,mode:'demo'});
  assert.equal((await respond(post('https://evil.example'),'logout')).status,403);
  assert.equal((await respond(get(),'session')).status,200);
  const logout=await respond(post(origin),'logout');
  assert.equal(logout.status,200);assert.match(logout.headers.get('set-cookie'),/Max-Age=0/);
  assert.equal((await respond(get(),'session')).status,401);
 }finally{try{await client.query('ROLLBACK')}finally{await client.end()}}
});
