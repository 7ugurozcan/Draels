// Internal cache orchestration; no HTTP route or provider client.
function createCacheService({read,lease,publish,reserve,load}){
 return async function get(kind,key){
  let cached;
  try { cached=await read(kind,key); } catch { return {state:'unavailable'}; }
  if(!cached||cached.state==='unavailable') return {state:'unavailable'};
  if(cached.state==='fresh') return cached;
  const fallback=()=>cached.state==='stale'?cached:{state:'unavailable'};
  let owned;
  try{
   owned=await lease.acquire(kind,key);
   if(!owned) return fallback();
   const latest=await read(kind,key);
   if(!latest||latest.state==='unavailable') return fallback();
   if(latest.state==='fresh') return latest;
   if(await reserve()!==true) return fallback();
   const payload=await load(kind,key);
   if(payload==null||await publish(owned,payload)!==true) return fallback();
   return {state:'fresh',payload};
  }catch{return fallback();}
  finally{if(owned){try{await lease.release(owned);}catch{ /* lease expires */ }}}
 };
}
module.exports={createCacheService};
