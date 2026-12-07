import test from 'node:test';
import assert from 'node:assert/strict';
import {createLoginHttp} from './login-http.mjs';
const origin='https://demo.example',env={VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'feat/account-wallet-demo',WALLET_DEMO_ENABLED:'1'};
const payload={nonce:'a'.repeat(64),address:'1'.repeat(32),signature:'b'.repeat(128)};
function req(body=JSON.stringify(payload),headers={}){return new Request(origin+'/login',{method:'POST',headers:{origin,'content-type':'application/json',...headers},body});}
function fixture(overrides={}){let calls=0;const handle=createLoginHttp({env,expectedOrigin:origin,allowAttempt:async()=>true,login:async p=>{calls++;assert.equal(p.signature.length,64);return {token:'c'.repeat(64)};},...overrides});return {handle,calls:()=>calls};}
test('success sets secure cookie and never returns token in JSON',async()=>{
 const f=fixture(),r=await f.handle(req());assert.equal(r.status,200);assert.deepEqual(await r.json(),{ok:true,mode:'demo'});
 assert.match(r.headers.get('set-cookie'),/Secure; HttpOnly; SameSite=Strict/);assert.equal(r.headers.get('cache-control'),'no-store');
});
test('wrong branch and origin fail closed',async()=>{
 const f=fixture({env:{...env,VERCEL_GIT_COMMIT_REF:'main'}});assert.equal((await f.handle(req())).status,404);assert.equal(f.calls(),0);
 const g=fixture();assert.equal((await g.handle(req(undefined,{origin:'https://other.example'}))).status,403);assert.equal(g.calls(),0);
});
test('rate limit and malformed or oversized body prevent login',async()=>{
 const f=fixture({allowAttempt:async()=>false});assert.equal((await f.handle(req())).status,429);assert.equal(f.calls(),0);
 const g=fixture();assert.equal((await g.handle(req('{'))).status,400);assert.equal((await g.handle(req('x'.repeat(2049)))).status,413);assert.equal(g.calls(),0);
});
test('failed authentication or unavailable limiter never sets cookie',async()=>{
 const f=fixture({login:async()=>null});const r=await f.handle(req());assert.equal(r.status,401);assert.equal(r.headers.get('set-cookie'),null);
 const g=fixture({allowAttempt:async()=>{throw Error('unavailable');}});assert.equal((await g.handle(req())).status,503);assert.equal(g.calls(),0);
});
