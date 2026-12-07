import test from 'node:test';
import assert from 'node:assert/strict';
import {createWalletRuntime} from './runtime.mjs';
const env={VERCEL_ENV:'preview',WALLET_DEMO_ENABLED:'1',WALLET_DEMO_DATABASE_URL:'postgresql://fixture:fake@db.example/draels_wallet_demo?sslmode=verify-full'};
const expectedOrigin='https://demo.example';
test('disabled runtime does not query database',async()=>{
 assert.equal(await createWalletRuntime({env:{...env,VERCEL_ENV:'production'},client:{query:()=>assert.fail('queried')}}),null);
});
test('wrong database identity rejected',async()=>{
 await assert.rejects(createWalletRuntime({env,expectedOrigin,client:{query:async()=>({rows:[{db:'production'}]})}}),/Unexpected wallet database/);
});
test('valid identity composes protected HTTP handler',async()=>{
 let calls=0;
 const respond=await createWalletRuntime({env,expectedOrigin,client:{query:async sql=>{calls++;assert.equal(sql,'SELECT current_database() AS db');return {rows:[{db:'draels_wallet_demo'}]}}}});
 assert.equal((await respond(new Request(expectedOrigin+'/session'),'session')).status,401);
 assert.equal(calls,1);
});
