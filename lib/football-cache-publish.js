// Fenced cache publication: lock the lease row before updating cached data.
function createCachePublisher(sql){
 if(typeof sql!=='function') throw new TypeError('SQL client required');
 return async function publish(lease,payload){
  if(!lease||typeof lease.cacheKey!=='string'||typeof lease.token!=='string'||payload==null) return false;
  try{
   const json=JSON.stringify(payload);
   if(typeof json!=='string'||json==='null'||json.length>1000000) return false;
   const rows=await sql`WITH owned AS MATERIALIZED (
    SELECT cache_key FROM public.football_cache_lease
    WHERE cache_key=${lease.cacheKey} AND owner_token=${lease.token}::uuid
    AND expires_at>clock_timestamp() FOR UPDATE
   ) INSERT INTO public.football_cache_v2(cache_key,payload,stored_at)
   SELECT cache_key,${json}::jsonb,clock_timestamp() FROM owned
   ON CONFLICT(cache_key) DO UPDATE SET payload=EXCLUDED.payload,stored_at=EXCLUDED.stored_at
   RETURNING cache_key`;
   return Array.isArray(rows)&&rows.length===1&&rows[0]?.cache_key===lease.cacheKey;
  }catch{return false;}
 };
}
module.exports={createCachePublisher};
