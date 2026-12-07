import {createHmac} from 'node:crypto';
// resolveIdentity must use a trusted ingress identity, never arbitrary forwarded headers.
export function createRateLimiter({client,secret,resolveIdentity,scope,limit=5}){
 if(!Buffer.isBuffer(secret)||secret.length<32||!['login','challenge'].includes(scope)||!Number.isInteger(limit)||limit<1||limit>10||typeof resolveIdentity!=='function')throw new TypeError('Invalid limiter configuration');
 return async request=>{
  const identity=await resolveIdentity(request);
  if(typeof identity!=='string'||!identity.length||identity.length>256)return false;
  const key=createHmac('sha256',secret).update(scope+'\0'+identity).digest('hex');
  const result=await client.query(`INSERT INTO draels_wallet_demo.rate_limits AS r (scope,key_hash,window_start,hits)
 VALUES ($1,$2,(floor(extract(epoch FROM statement_timestamp()) / 60)::bigint * 60000),1)
 ON CONFLICT (scope,key_hash,window_start) DO UPDATE SET hits=r.hits+1 WHERE r.hits < $3
 RETURNING hits`,[scope,key,limit]);
  return result.rowCount===1;
 };
}
