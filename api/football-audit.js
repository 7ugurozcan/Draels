const {randomUUID}=require('node:crypto');
const {createReservation}=require('../lib/football-quota');

const endpoints=['/status','/countries','/leagues','/fixtures?date=2026-12-07','/fixtures?live=all'];
const scope='draels-audit-2026-12-07-v1';

async function claim(sql,key){
 const rows=await sql`INSERT INTO public.football_cache(cache_key,payload,fetched_at,expires_at)
 VALUES (${key},'{"state":"claimed"}'::jsonb,now(),'infinity'::timestamptz)
 ON CONFLICT (cache_key) DO NOTHING RETURNING cache_key`;
 return rows.length===1;
}

async function read(sql,key){
 const rows=await sql`SELECT payload FROM public.football_cache WHERE cache_key=${key} AND expires_at>now()`;
 return rows[0]?.payload;
}

async function save(sql,key,payload){
 await sql`UPDATE public.football_cache SET payload=${JSON.stringify(payload)}::jsonb,fetched_at=now() WHERE cache_key=${key}`;
}

function fixture(row){
 return {fixture:{id:row.fixture?.id,date:row.fixture?.date,status:row.fixture?.status},league:{id:row.league?.id,name:row.league?.name,country:row.league?.country},teams:{home:row.teams?.home?.name,away:row.teams?.away?.name},goals:row.goals};
}

async function provider(path){
 const started=performance.now();
 let status=null;
 try{
  const response=await fetch('https://v3.football.api-sports.io'+path,{
   headers:{'x-apisports-key':process.env.API_FOOTBALL_KEY},redirect:'error',signal:AbortSignal.timeout(8000)
  });
  status=response.status;
  const body=await response.json();
  const errors=Object.keys(body.errors||{});
  const rows=Array.isArray(body.response)?body.response:null;
  const isStatus=path==='/status';
  const subscription=body.response?.subscription;
  const requests=body.response?.requests;
  const validStatus=subscription?.active===true&&Number.isInteger(requests?.current)&&Number.isInteger(requests?.limit_day);
  const sample=isStatus?{subscription:subscription&&{plan:subscription.plan,active:subscription.active},requests:requests&&{current:requests.current,limit_day:requests.limit_day}}:
   rows?.slice(0,3).map(row=>path==='/countries'?{name:row.name,code:row.code}:path==='/leagues'?{league:{id:row.league?.id,name:row.league?.name},country:row.country?.name,seasons:row.seasons?.map(season=>season.year)}:fixture(row));
  const coverage=path==='/leagues'&&rows?{
   countries:new Set(rows.map(row=>row.country?.name).filter(Boolean)).size,
   seasons:[...new Set(rows.flatMap(row=>row.seasons?.map(season=>season.year)||[]))].sort((a,b)=>a-b)
  }:undefined;
  return {state:'observed',path,httpStatus:status,ms:Math.round(performance.now()-started),ok:response.ok&&!errors.length&&(isStatus?validStatus:rows!==null),results:rows?.length??(isStatus&&validStatus?1:null),errors,paging:body.paging,sample,coverage,dailyRemaining:response.headers.get('x-ratelimit-requests-remaining')};
 }catch{
  return {state:'observed',path,httpStatus:status,ms:Math.round(performance.now()-started),ok:false,error:'transport_or_json_failure'};
 }
}

module.exports=async function(req,res){
 res.setHeader('Cache-Control','private, no-store');
 res.setHeader('Referrer-Policy','same-origin');
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('Content-Security-Policy',"default-src 'none'; form-action 'self'; frame-ancestors 'none'");
 const host=process.env.VERCEL_URL;
 if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='feat/parol-assets'||!host||req.headers.host!==host){
  return res.status(404).json({ok:false});
 }
 if(req.method==='GET'){
  return res.status(200).send('<!doctype html><meta name="referrer" content="same-origin"><title>Draels private Preview audit</title><h1>Draels private Preview audit</h1><form method="post"><button>Run bounded audit</button></form>');
 }
 if(req.method!=='POST'||req.headers.origin!=='https://'+host)return res.status(403).json({ok:false});
 if(!process.env.API_FOOTBALL_KEY||!process.env.DATABASE_URL)return res.status(503).json({ok:false,reason:'runtime_configuration'});
 try{
  const {neon}=await import('@neondatabase/serverless');
  const sql=neon(process.env.DATABASE_URL);
  const probe=scope+':probe:'+randomUUID();
  let concurrency;
  let cache;
  try{
   const claims=await Promise.all([claim(sql,probe),claim(sql,probe)]);
   concurrency=claims.filter(Boolean).length===1;
   const payload={state:'probe_ok'};
   await save(sql,probe,payload);
   cache=(await read(sql,probe))?.state===payload.state;
  }finally{
   await sql`DELETE FROM public.football_cache WHERE cache_key=${probe}`;
  }
  if(!concurrency||!cache)return res.status(503).json({ok:false,concurrency,cache});
  const reserve=createReservation(sql);
  const results=[];
  for(const path of endpoints){
   const key=scope+path;
   let result;
   if(await claim(sql,key)){
    result=await reserve()?await provider(path):{state:'quota_denied',path,ok:false};
    await save(sql,key,result);
   }else{
    result=await read(sql,key);
   }
   results.push(result);
   if(!result?.ok)break;
   if(path==='/status'&&result.sample.requests.limit_day-result.sample.requests.current<4)break;
  }
  return res.status(200).json({concurrency,cache,results});
 }catch{
  return res.status(503).json({ok:false,reason:'database_or_reservation_failure'});
 }
};
