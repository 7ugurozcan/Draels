import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/wallet-readiness.mjs';
test('Vercel bridge hides disabled endpoint',async()=>{
 const previous=process.env.WALLET_DEMO_ENABLED;
 process.env.WALLET_DEMO_ENABLED='0';
 try{
  const headers={};let body;
  const res={setHeader(k,v){headers[k]=v},end(v){body=v}};
  await handler({method:'GET'},res);
  assert.equal(res.statusCode,404);assert.equal(headers['cache-control'],'no-store');assert.deepEqual(JSON.parse(body),{ok:false});
 }finally{if(previous===undefined)delete process.env.WALLET_DEMO_ENABLED;else process.env.WALLET_DEMO_ENABLED=previous}
});

test('Vercel bridge rejects unrelated branch and accepts configured wallet branch',async()=>{
 const keys=['VERCEL_ENV','VERCEL_GIT_COMMIT_REF','WALLET_DEMO_ENABLED','WALLET_DEMO_DATABASE_URL'];
 const saved=Object.fromEntries(keys.map(k=>[k,process.env[k]]));
 try{
  Object.assign(process.env,{VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'feat/parol-assets',WALLET_DEMO_ENABLED:'1',WALLET_DEMO_DATABASE_URL:'postgresql://draels_wallet_app:fixture@db.example/draels_wallet_demo?sslmode=verify-full'});
  const invoke=async()=>{let body;const res={setHeader(){},end(v){body=JSON.parse(v)}};await handler({method:'GET'},res);return {status:res.statusCode,body}};
  assert.deepEqual(await invoke(),{status:404,body:{ok:false}});
  process.env.VERCEL_GIT_COMMIT_REF='feat/account-wallet-demo';
  assert.deepEqual(await invoke(),{status:200,body:{ok:true,mode:'demo',configurationReady:true,databaseVerified:false}});
 }finally{for(const k of keys){if(saved[k]===undefined)delete process.env[k];else process.env[k]=saved[k]}}
});
