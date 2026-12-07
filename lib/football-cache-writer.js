// Writes normalized sports payloads only; caller must validate payload provenance.
const {TTL}=require('./football-cache-policy');
function createCacheWriter(sql){
 if(typeof sql!=='function') throw new TypeError('SQL client required');
 return async function write(kind,key,payload){
  if(!Object.hasOwn(TTL,kind)||typeof key!=='string'||!key.length||kind.length+1+key.length>256||payload==null) return false;
  try {
   const json=JSON.stringify(payload);
   if(typeof json!=='string'||json.length>1000000) return false;
   const rows=await sql`INSERT INTO public.football_cache_v2(cache_key,payload,stored_at) VALUES (${kind+':'+key},${json}::jsonb,clock_timestamp()) ON CONFLICT(cache_key) DO UPDATE SET payload=EXCLUDED.payload,stored_at=EXCLUDED.stored_at RETURNING cache_key`;
   return Array.isArray(rows)&&rows.length===1&&rows[0]?.cache_key===kind+':'+key;
  } catch {return false;}
 };
}
module.exports={createCacheWriter};
