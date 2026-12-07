import test from 'node:test';
import assert from 'node:assert/strict';
import {createWalletHttpAdapter} from './http-adapter.mjs';
const env={VERCEL_ENV:'preview',WALLET_DEMO_ENABLED:'1'};
const request=()=>new Request('https://demo.example/logout',{method:'POST',headers:{origin:'https://demo.example','content-type':'application/json','sec-fetch-site':'same-origin',cookie:'fixture'}});
test('disabled and production never invoke handler',async()=>{
 for(const e of [{...env,VERCEL_ENV:'production'},{...env,WALLET_DEMO_ENABLED:'0'}]){
  const h=createWalletHttpAdapter({env:e,handle:()=>assert.fail('called')});
  assert.equal((await h(request(),'logout')).status,404);
 }
});
test('maps request metadata and preserves cookie clearing',async()=>{
 const h=createWalletHttpAdapter({env,handle:async(action,r)=>{
  assert.equal(action,'logout');assert.equal(r.method,'POST');assert.equal(r.origin,'https://demo.example');assert.equal(r.cookie,'fixture');assert.equal(r.fetchSite,'same-origin');assert.equal(r.contentType,'application/json');
  return {status:200,body:{ok:true},headers:{'set-cookie':'fixture=; Max-Age=0'}};
 }});
 const r=await h(request(),'logout');assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'no-store');assert.equal(r.headers.get('set-cookie'),'fixture=; Max-Age=0');assert.deepEqual(await r.json(),{ok:true});
});
test('handler exception sanitized',async()=>{
 const h=createWalletHttpAdapter({env,handle:()=>{throw Error('secret')}});
 const r=await h(request(),'logout');assert.equal(r.status,503);assert.deepEqual(await r.json(),{ok:false});
});
