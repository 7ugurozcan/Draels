import test from 'node:test';
import assert from 'node:assert/strict';
import {walletPreviewEnabled} from './preview-gate.mjs';
const env={VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'feat/account-wallet-demo',WALLET_DEMO_ENABLED:'1'};
test('only explicit wallet preview enabled',()=>assert.equal(walletPreviewEnabled(env),true));
test('other branches and missing metadata denied',()=>{
 for(const ref of [undefined,'main','feat/parol-assets']) assert.equal(walletPreviewEnabled({...env,VERCEL_GIT_COMMIT_REF:ref}),false);
});
test('production and disabled denied',()=>{
 assert.equal(walletPreviewEnabled({...env,VERCEL_ENV:'production'}),false);
 assert.equal(walletPreviewEnabled({...env,WALLET_DEMO_ENABLED:'0'}),false);
});
