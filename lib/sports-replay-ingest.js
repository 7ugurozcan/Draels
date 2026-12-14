'use strict';

const {eventKey}=require('./sports-fixture-index.js');
const {createLiveReplay}=require('./sports-live-replay.js');
const maxTimestamp=8640000000000000;
const time=value=>Number.isSafeInteger(value)&&value>=0&&value<=maxTimestamp;
const lanes=new Set(['score','odds','stats','events','footballStats','homeLineup','awayLineup']);

// Only a locally injected, synthetic source exists. Do not turn this into a URL
// fetch helper or allow a browser/user parameter to authorize a real provider.
function createReplayIngest({
 source='demo',mode='synthetic_offline',readBatch,clock=()=>Date.now(),
 replay=createLiveReplay(),baseBackoffMs=1000,maxBackoffMs=60000,timeoutMs=5000
}={}){
 if(source!=='demo'||mode!=='synthetic_offline')throw new Error('Live provider is not authorized/configured');
 if(typeof readBatch!=='function'||typeof clock!=='function'||typeof replay?.ingest!=='function')
  throw new TypeError('Replay, batch reader, and clock are required');
 if(!time(baseBackoffMs)||!time(maxBackoffMs)||baseBackoffMs<1||baseBackoffMs>maxBackoffMs||maxBackoffMs>3600000)
  throw new RangeError('Invalid retry policy');
 if(!time(timeoutMs)||timeoutMs<1||timeoutMs>60000)throw new RangeError('Invalid read timeout');

 let pending=null,lastClock=-1,retryAt=null,failures=0;
 let transport={state:'never_checked',lastCheckAt:null,lastCompletedAt:null,lastSuccessAt:null};
 function readClock(){
  const raw=clock();
  if(!time(raw))throw new RangeError('Invalid receipt clock');
  // Within one process, a wall-clock correction must not reorder receipts.
  lastClock=Math.max(raw,lastClock);
  return lastClock;
 }
 function fail(state, at, hint = null){
  failures=Math.min(24,failures+1);
  const localDelay=Math.min(maxBackoffMs,baseBackoffMs*2**(failures-1));
  const delay=time(hint)?Math.max(localDelay,hint):localDelay;
  retryAt=Math.min(at+delay,maxTimestamp);
  transport={...transport,state,lastCompletedAt:at};
  return {state,retryAt,received:0,accepted:0,decisions:{}};
 }
 async function run(start){
  transport={...transport,state:'checking',lastCheckAt:start};
  let response,timer;
  const controller=new AbortController();
  const timedOut=Symbol('timeout');
  try{
   response=await Promise.race([
    new Promise(resolve=>{timer=setTimeout(()=>{resolve(timedOut);controller.abort();},timeoutMs);}),
    Promise.resolve().then(()=>readBatch({signal:controller.signal}))
   ]);
  }catch{ return fail('transport_unavailable',readClock()); }
  finally{clearTimeout(timer);}
  const at=readClock();
  if(response===timedOut)return fail('transport_timeout',at);
  if(response?.status==='rate_limited')return fail('rate_limited',at,response.retryAfterMs);
  if(response?.status==='unavailable')return fail('transport_unavailable',at);
  if(response?.status!=='ok'||!Array.isArray(response.rows)||response.rows.length>250||
     !response.rows.every(row=>row?.source===source&&eventKey(row.source,row.eventId)&&lanes.has(row.channel)&&
        time(row.observedAt)&&row.observedAt<=at&&Number.isSafeInteger(row.revision)&&row.revision>=0))
    return fail('invalid_envelope',at);

  const decisions={};
  let accepted=0;
  // Envelope is prevalidated as a whole; normalized payload decisions remain per lane.
  for(const row of response.rows){
   const decision=replay.ingest(row,at);
   decisions[decision]=(decisions[decision]??0)+1;
   if(decision==='added'||decision==='updated')accepted++;
  }
  retryAt=null;failures=0;
  const state=response.rows.length===0?'empty':accepted===0?'no_accepted_changes':'accepted';
  transport={...transport,state,lastCompletedAt:at,lastSuccessAt:at};
  return {state,retryAt,received:response.rows.length,accepted,decisions};
 }

 function check(){
  if(pending)return pending;
  const at=readClock();
  if(retryAt!==null&&at<retryAt)return Promise.resolve({state:'deferred',retryAt,received:0,accepted:0,decisions:{}});
  pending=Promise.resolve().then(()=>run(at)).finally(()=>{pending=null;});
  return pending;
 }
 function status(){return {...transport,retryAt,consecutiveFailures:failures};}

 return Object.freeze({check,status});
}
module.exports={createReplayIngest};
