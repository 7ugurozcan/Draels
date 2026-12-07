import test from 'node:test';
import assert from 'node:assert/strict';
import {createRateLimiter} from './rate-limit.mjs';
const secret=Buffer.alloc(32,7);
test('quota uses hashed identity and atomic SQL with database time',async()=>{
 let args;const allow=createRateLimiter({client:{query:async(...a)=>{args=a;return {rowCount:1};}},secret,scope:'login',resolveIdentity:()=> 'fixture-client'});
 assert.equal(await allow({}),true);
 assert.match(args[0],/ON CONFLICT/);assert.match(args[0],/statement_timestamp/);
 assert.equal(args[1][0],'login');assert.match(args[1][1],/^[a-f0-9]{64}$/);assert.equal(args[1][2],5);
 assert.ok(!JSON.stringify(args).includes('fixture-client'));
});
test('missing identity and exhausted quota fail closed',async()=>{
 let calls=0;const client={query:async()=>{calls++;return {rowCount:0};}};
 assert.equal(await createRateLimiter({client,secret,scope:'login',resolveIdentity:()=>null})({}),false);
 assert.equal(calls,0);
 assert.equal(await createRateLimiter({client,secret,scope:'challenge',resolveIdentity:()=> 'fixture'})({}),false);
 assert.equal(calls,1);
});
test('invalid configuration and database failure are not allowed',async()=>{
 assert.throws(()=>createRateLimiter({secret:Buffer.alloc(1),scope:'login',resolveIdentity:()=> 'x'}));
 const allow=createRateLimiter({client:{query:async()=>{throw Error('unavailable');}},secret,scope:'login',resolveIdentity:()=> 'x'});
 await assert.rejects(allow({}),/unavailable/);
});
