import {authenticateDemoSession} from './session-auth.mjs';
import {readSessionCookie,clearSessionCookie} from './session-cookie.mjs';
import {allowDemoMutation} from './request-guard.mjs';
// Internal handler; no public route or database connection is registered.
export function createSessionHandler({store,writer,expectedOrigin,clock=Date.now}){
 const response=(status,body,extra={})=>({status,headers:{'cache-control':'no-store','content-type':'application/json',...extra},body});
 return async function handle(action,request={}){
  if(action!=='session'&&action!=='logout') return response(404,{ok:false});
  if(action==='session'&&request.method!=='GET') return response(405,{ok:false});
  if(action==='logout'&&!allowDemoMutation(request,expectedOrigin)) return response(403,{ok:false});
  const token=readSessionCookie(request.cookie);
  if(!token) return response(401,{ok:false});
  try {
   const now=clock();
   const identity=await authenticateDemoSession(store,token,now);
   if(!identity) return response(401,{ok:false});
   if(action==='session') return response(200,{ok:true,userId:identity.userId,mode:'demo'});
   if(!await writer.revokeOwnedSession(identity,now)) return response(409,{ok:false});
   return response(200,{ok:true},{'set-cookie':clearSessionCookie()});
  } catch {return response(503,{ok:false});}
 };
}
