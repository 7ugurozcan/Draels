const {createReservation}=require('./football-quota');
const {fetchFootballStatus}=require('./football-status');
// Internal composition only. No public route or automatic upstream requests.
async function checkFootballConnection({sql,privateAccessVerified=false,env=process.env,fetchImpl=fetch}={}) {
  if(privateAccessVerified!==true || env.VERCEL_ENV!=='preview') return {ok:false,reason:'private_preview_required'};
  if(typeof sql!=='function') return {ok:false,reason:'database_not_configured'};
  return fetchFootballStatus({reserve:createReservation(sql),privateAccessVerified,env,fetchImpl});
}
module.exports={checkFootballConnection};
