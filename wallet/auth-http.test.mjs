import test from 'node:test';
import assert from 'node:assert/strict';
import {createWalletAuthHttp} from './auth-http.mjs';
const origin='https://demo.example',env={VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'feat/account-wallet-demo',WALLET_DEMO_ENABLED:'1'};
const req=()=>new Request(origin+'/challenge',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({address:'1'.repeat(32)})});
test('disabled composition needs no database or secret',async()=>{
 const handle=createWalletAuthHttp({env:{VERCEL_ENV:'production'}});assert.equal((await handle('challenge',req())).status,404);
});
test('challenge composition uses shared quota before issuing',async()=>{
 const calls=[];const pool={query:async(sql,p)=>{calls.push({sql,p});return {rowCount:1};}};
 const handle=createWalletAuthHttp({pool,secret:Buffer.alloc(32,1),resolveIdentity:()=> 'fixture',expectedOrigin:origin,env});
 const r=await handle('challenge',req());assert.equal(r.status,200);assert.equal(calls.length,2);assert.equal(calls[0].p[0],'challenge');assert.match(calls[1].sql,/INSERT INTO draels_wallet_demo.challenges/);
 assert.equal((await handle('unknown',req())).status,404);assert.equal(calls.length,2);
});
test('missing trusted identity blocks both operations',async()=>{
 const pool={query:async()=>{throw Error('unexpected query');}};
 const handle=createWalletAuthHttp({pool,secret:Buffer.alloc(32,1),resolveIdentity:()=>null,expectedOrigin:origin,env});
 assert.equal((await handle('challenge',req())).status,429);assert.equal((await handle('login',req())).status,429);
});
