import test from 'node:test';
import assert from 'node:assert/strict';
import {createDemoWriter} from './postgres-write.mjs';
import {hashToken} from './model.mjs';
test('registration uses one atomic statement and stores only digest', async()=>{
 let calls=[];
 const writer=createDemoWriter({query:async(sql,params)=>{calls.push({sql,params});return {rowCount:1}}});
 const result=await writer.registerFixture('Demo_User',100);
 assert.equal(calls.length,1);
 assert.match(calls[0].sql,/WITH new_user AS/);
 assert.equal(calls[0].params[1],'demo_user');
 assert.equal(calls[0].params[5],hashToken(result.token));
 assert.ok(!calls[0].params.includes(result.token));
 assert.equal(result.expiresAt,1800100);
});
test('failed insert returns no credentials',async()=>{
 const writer=createDemoWriter({query:async()=>{throw new Error('duplicate')}});
 await assert.rejects(writer.registerFixture('demo_user',100),/duplicate/);
});
test('revocation is scoped to authenticated identity',async()=>{
 const writer=createDemoWriter({query:async(sql,params)=>{
 assert.match(sql,/user_id = \$3/);assert.deepEqual(params,[100,'s','u','demo']);return {rowCount:1};
 }});
 assert.equal(await writer.revokeOwnedSession({mode:'demo',sessionId:'s',userId:'u'},100),true);
});
test('non-demo identity rejected before query',async()=>{
 const writer=createDemoWriter({query:async()=>assert.fail('queried')});
 await assert.rejects(writer.revokeOwnedSession({mode:'live'},100),TypeError);
});
