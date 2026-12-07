import {walletPreviewEnabled} from './preview-gate.mjs';
import {allowDemoMutation} from './request-guard.mjs';
import {sessionCookie} from './session-cookie.mjs';
// Internal adapter only; no public route. Rate limiter must be injected and shared.
export function createLoginHttp({login,allowAttempt,expectedOrigin,env=process.env}){
 const reply=(status,body,extra={})=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff','x-robots-tag':'noindex',...extra}});
 return async request=>{
  if(!walletPreviewEnabled(env))return reply(404,{ok:false});
  if(!allowDemoMutation({method:request.method,origin:request.headers.get('origin'),contentType:request.headers.get('content-type'),fetchSite:request.headers.get('sec-fetch-site')??undefined},expectedOrigin))return reply(403,{ok:false});
  try{
   if(!await allowAttempt(request))return reply(429,{ok:false});
   const reader=request.body?.getReader();
   if(!reader)return reply(400,{ok:false});
   const chunks=[];let length=0;
   try{
    for(;;){const {done,value}=await reader.read();if(done)break;length+=value.byteLength;if(length>2048){await reader.cancel();return reply(413,{ok:false});}chunks.push(Buffer.from(value));}
   }finally{reader.releaseLock();}
   let p;try{p=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{return reply(400,{ok:false});}
   if(!p||typeof p.nonce!=='string'||!/^[a-f0-9]{64}$/.test(p.nonce)||typeof p.address!=='string'||!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(p.address)||typeof p.signature!=='string'||!/^[a-f0-9]{128}$/.test(p.signature))return reply(400,{ok:false});
   const result=await login({nonce:p.nonce,address:p.address,signature:Buffer.from(p.signature,'hex')});
   if(!result)return reply(401,{ok:false});
   return reply(200,{ok:true,mode:'demo'},{'set-cookie':sessionCookie(result.token)});
  }catch{return reply(503,{ok:false});}
 };
}
