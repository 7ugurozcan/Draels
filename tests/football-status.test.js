const {test}=require('node:test');
const assert=require('node:assert/strict');
const {fetchFootballStatus}=require('../lib/football-status');
const env={API_FOOTBALL_KEY:'mock-only'};
test('private access, missing key and denied quota block upstream',async()=>{
 let calls=0;
 const fetchImpl=async()=>{calls++;throw Error('unexpected')};
 for(const [opts,reason] of [[{privateAccessVerified:false},'access_not_verified'],[{env:{}},'missing_configuration'],[{reserve:async()=>false},'quota_denied'],[{reserve:async()=>{throw Error('db')}},'request_failed']]){
 assert.equal((await fetchFootballStatus({env,privateAccessVerified:true,reserve:async()=>true,fetchImpl,...opts})).reason,reason);
 }
 assert.equal(calls,0);
});
test('successful mock status returns only selected fields',async()=>{
 const result=await fetchFootballStatus({env,privateAccessVerified:true,reserve:async()=>true,fetchImpl:async()=>({ok:true,json:async()=>({response:{subscription:{active:true,plan:'Free'},requests:{current:1,limit_day:100},account:{secret:'never-return'}}})})});
 assert.deepEqual(result,{ok:true,active:true,plan:'Free',current:1,limit:100});
});
test('provider and malformed responses fail closed',async()=>{
 for(const [body,reason] of [[{errors:{token:'bad'}},'provider_error'],[{},'invalid_response']]){
 assert.equal((await fetchFootballStatus({env,privateAccessVerified:true,reserve:async()=>true,fetchImpl:async()=>({ok:true,json:async()=>body})})).reason,reason);
 }
});
