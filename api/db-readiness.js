// Preview-only database readiness probe; never calls the football provider.
module.exports=async function(req,res){
 res.setHeader('Cache-Control','no-store');
 res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method!=='GET')return res.status(405).json({ok:false});
 if(process.env.VERCEL_ENV!=='preview')return res.status(404).json({ok:false});
 try{
  const {neon}=await import('@neondatabase/serverless');
  const sql=neon(process.env.DATABASE_URL);
  const rows=await sql`SELECT to_regprocedure('public.reserve_football_request()') IS NOT NULL AS quota_ready, to_regclass('public.football_cache') IS NOT NULL AS cache_ready`;
  const ok=rows[0]?.quota_ready===true&&rows[0]?.cache_ready===true;
  const schema=await sql`SELECT table_name,column_name,data_type FROM information_schema.columns WHERE table_schema='public' AND table_name IN ('football_quota','football_cache') ORDER BY table_name,ordinal_position`;
  const privileges=await sql`SELECT has_function_privilege(current_user,'public.reserve_football_request()','EXECUTE') AS quota_execute, has_table_privilege(current_user,'public.football_cache','SELECT,INSERT,UPDATE') AS cache_access`;
  return res.status(ok?200:503).json({ok,mode:'mock',upstreamEnabled:false,providerConfigured:Boolean(process.env.API_FOOTBALL_KEY),schema,privileges:privileges[0]});
 }catch{return res.status(503).json({ok:false,mode:'mock',upstreamEnabled:false});}
};
