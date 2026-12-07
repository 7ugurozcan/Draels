import {walletPreviewEnabled} from './preview-gate.mjs';
import {allowDemoMutation} from './request-guard.mjs';
import {createChallenge,challengeMessage} from './phantom-challenge.mjs';
// Internal adapter; no public route. Shared limiter required.
export function createChallengeHttp({store,allowAttempt,expectedOrigin,env=process.env}){
 const reply=(status,body)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff','x-robots-tag':'noindex'}});
 return async request=>{
  if(!walletPreviewEnabled(env))return reply(404,{ok:false});
  if(!allowDemoMutation({method:request.method,origin:request.headers.get('origin'),contentType:request.headers.get('content-type'),fetchSite:request.headers.get('sec-fetch-site')??undefined},expectedOrigin))return reply(403,{ok:false});
  try{
   if(!await allowAttempt(request))return reply(429,{ok:false});
   const reader=request.body?.getReader();if(!reader)return reply(400,{ok:false});
   const chunks=[];let length=0;
   try{for(;;){const {done,value}=await reader.read();if(done)break;length+=value.byteLength;if(length>512){await reader.cancel();return reply(413,{ok:false});}chunks.push(Buffer.from(value));}}finally{reader.releaseLock();}
   let p;try{p=JSON.parse(Buffer.concat(chunks).toString('utf8'));createChallenge({address:p?.address,origin:expectedOrigin});}catch{return reply(400,{ok:false});}
   const c=await store.issue(p.address);
   return reply(200,{ok:true,nonce:c.nonce,address:c.address,origin:c.origin,issuedAt:c.issuedAt,expiresAt:c.expiresAt,message:challengeMessage(c)});
  }catch{return reply(503,{ok:false});}
 };
}
