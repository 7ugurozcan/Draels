import test from 'node:test';
import assert from 'node:assert/strict';
import {createSessionHandler} from './session-handler.mjs';
import {createDemoUser,issueDemoSession} from './model.mjs';
const now=1000,origin='https://demo.example';
function fixture(){
 const user=createDemoUser('fixture',now),{token,record}=issueDemoSession(user,now);
 const store={findSessionWithUser:async()=>({user,session:record})};
 const writer={revokeOwnedSession:async identity=>{assert.equal(identity.userId,user.id);record.revokedAt=now;return true}};
 return {store,writer,user,request:{cookie:'__Host-draels-demo='+token,method:'POST',origin,contentType:'application/json'}};
}
test('session returns only public demo identity and no-store',async()=>{
 const f=fixture(),h=createSessionHandler({...f,expectedOrigin:origin,clock:()=>now});
 const r=await h('session',{...f.request,method:'GET'});
 assert.equal(r.status,200);assert.deepEqual(r.body,{ok:true,userId:f.user.id,mode:'demo'});assert.equal(r.headers['cache-control'],'no-store');
});
test('logout revokes session and clears cookie',async()=>{
 const f=fixture(),h=createSessionHandler({...f,expectedOrigin:origin,clock:()=>now});
 const r=await h('logout',f.request);assert.equal(r.status,200);assert.match(r.headers['set-cookie'],/Max-Age=0/);
 assert.equal((await h('session',{...f.request,method:'GET'})).status,401);
});
test('foreign origin rejected before storage access',async()=>{
 const h=createSessionHandler({store:{findSessionWithUser:()=>assert.fail('queried')},expectedOrigin:origin});
 assert.equal((await h('logout',{...fixture().request,origin:'https://evil.example'})).status,403);
});
test('missing token and storage failure fail closed',async()=>{
 const f=fixture(),h=createSessionHandler({...f,store:{findSessionWithUser:async()=>{throw Error('secret')}},expectedOrigin:origin,clock:()=>now});
 assert.equal((await h('session',{method:'GET'})).status,401);
 const r=await h('session',{...f.request,method:'GET'});assert.equal(r.status,503);assert.deepEqual(r.body,{ok:false});
});
