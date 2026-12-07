import {createChallengeHttp} from './challenge-http.mjs';
import {createLoginHttp} from './login-http.mjs';
import {createRateLimiter} from './rate-limit.mjs';
import {createChallengeStore} from './challenge-store.mjs';
import {createWalletLogin} from './wallet-login.mjs';
import {walletPreviewEnabled} from './preview-gate.mjs';
// Internal composition only. No public route, no default ingress identity.
export function createWalletAuthHttp({pool,secret,resolveIdentity,expectedOrigin,env=process.env}){
 const disabled=()=>new Response(JSON.stringify({ok:false}),{status:404,headers:{'content-type':'application/json','cache-control':'no-store','x-robots-tag':'noindex'}});
 if(!walletPreviewEnabled(env))return async()=>disabled();
 const shared={client:pool,secret,resolveIdentity};
 const common={expectedOrigin,env};
 const challenge=createChallengeHttp({...common,store:createChallengeStore({client:pool,expectedOrigin}),allowAttempt:createRateLimiter({...shared,scope:'challenge'})});
 const login=createLoginHttp({...common,login:createWalletLogin({pool,expectedOrigin}),allowAttempt:createRateLimiter({...shared,scope:'login'})});
 return async(action,request)=>{
  if(!walletPreviewEnabled(env))return disabled();
  if(action==='challenge')return challenge(request);
  if(action==='login')return login(request);
  return disabled();
 };
}
