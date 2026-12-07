const {randomUUID}=require('node:crypto');
const {TTL}=require('./football-cache-policy');
function createCacheLease(sql){
 if(typeof sql!=='function') throw new TypeError('SQL client required');
 return {
  async acquire(kind,key){
   if(!Object.hasOwn(TTL,kind)||typeof key!=='string'||!key.length||kind.length+1+key.length>256) return null;
   const cacheKey=kind+':'+key, token=randomUUID();
   const rows=await sql`INSERT INTO public.football_cache_lease(cache_key,owner_token,expires_at) VALUES (${cacheKey},${token}::uuid,clock_timestamp()+interval '30 seconds') ON CONFLICT(cache_key) DO UPDATE SET owner_token=EXCLUDED.owner_token,expires_at=EXCLUDED.expires_at WHERE football_cache_lease.expires_at<=clock_timestamp() RETURNING owner_token`;
   return Array.isArray(rows)&&rows.length===1&&rows[0]?.owner_token===token?{cacheKey,token}:null;
  },
  async release(lease){
   if(!lease||typeof lease.cacheKey!=='string'||typeof lease.token!=='string') return false;
   const rows=await sql`DELETE FROM public.football_cache_lease WHERE cache_key=${lease.cacheKey} AND owner_token=${lease.token}::uuid RETURNING cache_key`;
   return Array.isArray(rows)&&rows.length===1&&rows[0]?.cache_key===lease.cacheKey;
  }
 };
}
module.exports={createCacheLease};
