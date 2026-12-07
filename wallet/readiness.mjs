import {readWalletPreviewConfig} from './preview-config.mjs';
// Configuration readiness only; never claims database connectivity.
export function walletReadiness(request,env=process.env){
 const reply=(status,body)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json','cache-control':'no-store'}});
 if(env.VERCEL_ENV!=='preview'||env.WALLET_DEMO_ENABLED!=='1') return reply(404,{ok:false});
 if(request.method!=='GET') return reply(405,{ok:false});
 try{
  const config=readWalletPreviewConfig(env);
  if(!config||new URL(config.connectionString).username!=='draels_wallet_app') return reply(503,{ok:false});
  return reply(200,{ok:true,mode:'demo',configurationReady:true,databaseVerified:false});
 }catch{return reply(503,{ok:false});}
}
