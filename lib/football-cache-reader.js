// Dependency-injected cache reader. No network on import.
const {cachePolicy}=require('./football-cache-policy');
function createCacheReader(sql, now=Date.now) {
 if(typeof sql!=='function') throw new TypeError('SQL client required');
 return async function read(kind,key){
  if(typeof key!=='string'||!key.length||key.length>256) return {state:'miss'};
  try {
   const rows=await sql`SELECT payload, stored_at FROM public.football_cache_v2 WHERE cache_key = ${kind+':'+key}`;
   if(!Array.isArray(rows)||rows.length!==1) return {state:'miss'};
   const row=rows[0];
   const storedAt=row.stored_at instanceof Date?row.stored_at.getTime():typeof row.stored_at==='string'?Date.parse(row.stored_at):NaN;
   const state=cachePolicy(kind,storedAt,now());
   return state==='miss'||row.payload==null?{state:'miss'}:{state,payload:row.payload,storedAt};
  } catch {return {state:'unavailable'};}
 };
}
module.exports={createCacheReader};
