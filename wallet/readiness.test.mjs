import test from 'node:test';
import assert from 'node:assert/strict';
import {walletReadiness} from './readiness.mjs';
const env={VERCEL_ENV:'preview',WALLET_DEMO_ENABLED:'1',WALLET_DEMO_DATABASE_URL:'postgresql://draels_wallet_app:fixture@db.example/draels_wallet_demo?sslmode=verify-full'};
const req=new Request('https://demo.example/readiness');
test('production readiness hidden',()=>assert.equal(walletReadiness(req,{...env,VERCEL_ENV:'production'}).status,404));
test('configuration ready does not imply connectivity',async()=>{
 const r=walletReadiness(req,env);assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'no-store');assert.deepEqual(await r.json(),{ok:true,mode:'demo',configurationReady:true,databaseVerified:false});
});
test('invalid configuration sanitized',async()=>{
 const r=walletReadiness(req,{...env,WALLET_DEMO_DATABASE_URL:'secret-invalid'});assert.equal(r.status,503);assert.deepEqual(await r.json(),{ok:false});
});
test('mutation rejected',()=>assert.equal(walletReadiness(new Request(req.url,{method:'POST'}),env).status,405));
