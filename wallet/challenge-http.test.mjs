import test from 'node:test';
import assert from 'node:assert/strict';
import {createChallengeHttp} from './challenge-http.mjs';
import {createChallenge,challengeMessage} from './phantom-challenge.mjs';
const origin='https://demo.example',address='1'.repeat(32),env={VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'feat/account-wallet-demo',WALLET_DEMO_ENABLED:'1'};
function req(body=JSON.stringify({address}),headers={}){return new Request(origin+'/challenge',{method:'POST',headers:{origin,'content-type':'application/json',...headers},body});}
function fixture(overrides={}){let calls=0;const c=createChallenge({address,origin,now:1000});const handle=createChallengeHttp({env,expectedOrigin:origin,allowAttempt:async()=>true,store:{issue:async a=>{calls++;assert.equal(a,address);return c;}},...overrides});return {handle,c,calls:()=>calls};}
test('challenge returns exact signable message and no cache',async()=>{
 const f=fixture(),r=await f.handle(req());assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'no-store');assert.deepEqual(await r.json(),{ok:true,...f.c,message:challengeMessage(f.c)});
});
test('wrong branch and origin prevent issuance',async()=>{
 const f=fixture({env:{...env,VERCEL_GIT_COMMIT_REF:'main'}});assert.equal((await f.handle(req())).status,404);assert.equal(f.calls(),0);
 const g=fixture();assert.equal((await g.handle(req(undefined,{origin:'https://other.example'}))).status,403);assert.equal(g.calls(),0);
});
test('invalid address, oversized body and quota exhaustion reject',async()=>{
 const f=fixture();assert.equal((await f.handle(req('{"address":"bad"}'))).status,400);assert.equal((await f.handle(req('x'.repeat(513)))).status,413);assert.equal(f.calls(),0);
 const g=fixture({allowAttempt:async()=>false});assert.equal((await g.handle(req())).status,429);assert.equal(g.calls(),0);
});
test('store failure does not leak error',async()=>{
 const f=fixture({store:{issue:async()=>{throw Error('private fixture');}}});const r=await f.handle(req());assert.equal(r.status,503);assert.deepEqual(await r.json(),{ok:false});
});
