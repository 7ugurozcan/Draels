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
  return res.status(ok?200:503).json({ok,mode:'mock',upstreamEnabled:false});
 }catch{return res.status(503).json({ok:false,mode:'mock',upstreamEnabled:false});}
};
