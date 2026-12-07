const {test}=require('node:test');
const assert=require('node:assert/strict');
const {checkFootballConnection}=require('../lib/football-connection');
const {createReservation}=require('../lib/football-quota');
const env={VERCEL_ENV:'preview',API_FOOTBALL_KEY:'mock-only'};
test('preview and private access gates prevent database and network calls',async()=>{
 const unexpected=()=>{throw Error('unexpected call')};
 for(const options of [{privateAccessVerified:false},{env:{...env,VERCEL_ENV:'production'}},{env:{...env,VERCEL_ENV:undefined}}]){
  assert.deepEqual(await checkFootballConnection({env,privateAccessVerified:true,sql:unexpected,fetchImpl:unexpected,...options}),{ok:false,reason:'private_preview_required'});
 }
 assert.equal((await checkFootballConnection({env,privateAccessVerified:true,fetchImpl:unexpected})).reason,'database_not_configured');
});
test('reservation accepts only one strict boolean true row',async()=>{
 for(const rows of [null,[],[{allowed:'true'}],[{allowed:1}],[{allowed:true},{allowed:true}],[{allowed:false}]]){
  assert.equal(await createReservation(async()=>rows)(),false);
 }
 assert.equal(await createReservation(async()=>[{allowed:true}])(),true);
});
test('reservation precedes mocked provider and failures never reach provider',async()=>{
 const order=[];
 const fetchImpl=async()=>{order.push('provider');return {ok:true,json:async()=>({response:{subscription:{active:true,plan:'Free'},requests:{current:1,limit_day:100}}})}};
 const options={env,privateAccessVerified:true,fetchImpl};
 assert.equal((await checkFootballConnection({...options,sql:async()=>{order.push('database');return [{allowed:true}]}})).ok,true);
 assert.deepEqual(order,['database','provider']);
 order.length=0;
 assert.equal((await checkFootballConnection({...options,sql:async()=>[{allowed:false}]})).reason,'quota_denied');
 assert.equal((await checkFootballConnection({...options,sql:async()=>{throw Error('offline')}})).reason,'request_failed');
 assert.deepEqual(order,[]);
});
