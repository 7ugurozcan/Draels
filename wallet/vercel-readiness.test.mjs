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
