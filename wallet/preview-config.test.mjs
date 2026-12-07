import test from 'node:test';
import assert from 'node:assert/strict';
import {readWalletPreviewConfig} from './preview-config.mjs';
const url='postgresql://fixture:fake@db.example/draels_wallet_demo?sslmode=verify-full';
const env={VERCEL_ENV:'preview',WALLET_DEMO_ENABLED:'1',WALLET_DEMO_DATABASE_URL:url};
test('production and disabled preview never enable database',()=>{
 assert.equal(readWalletPreviewConfig({...env,VERCEL_ENV:'production'}),null);
 assert.equal(readWalletPreviewConfig({...env,WALLET_DEMO_ENABLED:'0'}),null);
});
test('explicit preview configuration accepted',()=>assert.equal(readWalletPreviewConfig(env).mode,'demo'));
test('missing or unsafe configuration fails closed without leaking URL',()=>{
 for(const raw of [undefined,'invalid',url.replace('verify-full','disable'),url.replace('draels_wallet_demo','production'),url+'&sslmode=disable']){
  assert.throws(()=>readWalletPreviewConfig({...env,WALLET_DEMO_DATABASE_URL:raw}),/^Error: (Invalid|Wallet demo database configuration missing)/);
 }
});
