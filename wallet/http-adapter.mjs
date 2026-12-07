// Internal Fetch API adapter; no public route registered.
export function createWalletHttpAdapter({handle,env=process.env}){
 return async function respond(request,action){
  const json=(status,body)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json','cache-control':'no-store'}});
  if(env.VERCEL_ENV!=='preview'||env.WALLET_DEMO_ENABLED!=='1') return json(404,{ok:false});
  try {
   const result=await handle(action,{method:request.method,cookie:request.headers.get('cookie')??undefined,origin:request.headers.get('origin')??undefined,contentType:request.headers.get('content-type')??undefined,fetchSite:request.headers.get('sec-fetch-site')??undefined});
   return new Response(JSON.stringify(result.body),{status:result.status,headers:{...result.headers,'cache-control':'no-store','content-type':'application/json'}});
  } catch {return json(503,{ok:false});}
 };
}
