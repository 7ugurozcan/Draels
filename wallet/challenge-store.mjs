import {createChallenge,verifyChallenge} from './phantom-challenge.mjs';
// Internal server service. expectedOrigin must come from trusted configuration.
export function createChallengeStore({client,expectedOrigin,clock=Date.now}){
 const url=new URL(expectedOrigin);
 if(url.protocol!=='https:'||url.origin!==expectedOrigin)throw new Error('Invalid origin');
 return {
 async issue(address){
  const c=createChallenge({address,origin:expectedOrigin,now:clock()});
  await client.query('INSERT INTO draels_wallet_demo.challenges (nonce,address,origin,issued_at,expires_at) VALUES ($1,$2,$3,$4,$5)',[c.nonce,c.address,c.origin,c.issuedAt,c.expiresAt]);
  return c;
 },
 async consume({nonce,address,signature}){
  if(typeof nonce!=='string'||!/^[a-f0-9]{64}$/.test(nonce))return false;
  const {rows}=await client.query('SELECT nonce,address,origin,issued_at,expires_at FROM draels_wallet_demo.challenges WHERE nonce=$1 AND consumed_at IS NULL',[nonce]);
  if(rows.length!==1)return false;
  const r=rows[0],c={nonce:r.nonce,address:r.address,origin:r.origin,issuedAt:Number(r.issued_at),expiresAt:Number(r.expires_at)};
  if(!verifyChallenge({challenge:c,address,origin:expectedOrigin,signature,now:clock()}))return false;
  const now=clock();
  const result=await client.query('UPDATE draels_wallet_demo.challenges SET consumed_at=$2 WHERE nonce=$1 AND consumed_at IS NULL AND issued_at <= $2 AND expires_at > $2 AND address=$3 AND origin=$4 AND issued_at=$5 AND expires_at=$6 RETURNING nonce',[nonce,now,address,expectedOrigin,c.issuedAt,c.expiresAt]);
  return result.rowCount===1;
 }
 };
}
