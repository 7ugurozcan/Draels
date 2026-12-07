import {createChallengeStore} from './challenge-store.mjs';
import {issueDemoSession} from './model.mjs';
// Internal DEMO service. pool.connect must lease an exclusive PostgreSQL client.
export function createWalletLogin({pool,expectedOrigin,clock=Date.now}){
 return async function login(payload){
  const client=await pool.connect();
  let discard=false;
  try {
   await client.query('BEGIN');
   const store=createChallengeStore({client,expectedOrigin,clock});
   if(!await store.consume(payload)){await client.query('ROLLBACK');return null;}
   const {rows}=await client.query("SELECT u.id,u.mode FROM draels_wallet_demo.wallet_links l JOIN draels_wallet_demo.users u ON u.id=l.user_id WHERE l.chain='solana' AND l.address=$1 AND u.mode='demo'",[payload.address]);
   if(rows.length!==1){await client.query('ROLLBACK');return null;}
   const {token,record:s}=issueDemoSession(rows[0],clock());
   const result=await client.query('INSERT INTO draels_wallet_demo.sessions (id,user_id,token_hash,mode,created_at,expires_at) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id',[s.id,s.userId,s.tokenHash,s.mode,s.createdAt,s.expiresAt]);
   if(result.rowCount!==1)throw Error('Session insert failed');
   await client.query('COMMIT');
   return {token,sessionId:s.id,expiresAt:s.expiresAt};
  }catch(error){
   try{await client.query('ROLLBACK');}catch{discard=true;}
   throw error;
  }finally{client.release(discard);}
 };
}
