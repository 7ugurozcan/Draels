import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign,randomUUID} from 'node:crypto';
import pg from 'pg';
import {createChallengeStore} from './challenge-store.mjs';
import {challengeMessage} from './phantom-challenge.mjs';
import {createWalletLogin} from './wallet-login.mjs';
import {hashToken} from './model.mjs';
test('real PostgreSQL wallet login race and rollback',{skip:process.env.WALLET_CI!=='1'},async()=>{
 const admin=new pg.Client({host:'127.0.0.1',user:'wallet_ci',database:'wallet_ci'});
 const pool=new pg.Pool({host:'127.0.0.1',user:'wallet_ci',database:'wallet_ci',max:2});
 const restricted={async connect(){const c=await pool.connect();try{await c.query('SET ROLE draels_wallet_app');return c;}catch(e){c.release(true);throw e;}}};
 const origin='https://demo.example';
 try{
  await admin.connect();
  const {publicKey,privateKey}=generateKeyPairSync('ed25519');
  const raw=publicKey.export({format:'der',type:'spki'}).subarray(-32);
  const alphabet='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  let n=BigInt('0x'+raw.toString('hex')),address='';
  while(n){address=alphabet[Number(n%58n)]+address;n/=58n;}
  for(const b of raw){if(b!==0)break;address='1'+address;}
  const store=createChallengeStore({client:admin,expectedOrigin:origin});
  const c=await store.issue(address);
  const payload={nonce:c.nonce,address,signature:sign(null,Buffer.from(challengeMessage(c)),privateKey)};
  const login=createWalletLogin({pool:restricted,expectedOrigin:origin});
  assert.equal(await login(payload),null);
  assert.equal((await admin.query('SELECT consumed_at FROM draels_wallet_demo.challenges WHERE nonce=$1',[c.nonce])).rows[0].consumed_at,null);
  const id=randomUUID();
  await admin.query('INSERT INTO draels_wallet_demo.users(id,username,created_at) VALUES ($1,$2,$3)',[id,'w_'+id.replaceAll('-','').slice(0,20),Date.now()]);
  await admin.query("INSERT INTO draels_wallet_demo.wallet_links VALUES ('solana',$1,$2,$3)",[address,id,Date.now()]);
  const results=await Promise.all([login(payload),login(payload)]);
  assert.equal(results.filter(Boolean).length,1);
  const session=results.find(Boolean);
  const rows=(await admin.query('SELECT token_hash FROM draels_wallet_demo.sessions WHERE user_id=$1',[id])).rows;
  assert.equal(rows.length,1);
  assert.equal(rows[0].token_hash,hashToken(session.token));
  assert.equal(await login(payload),null);
  const c2=await store.issue(address);
  const p2={nonce:c2.nonce,address,signature:sign(null,Buffer.from(challengeMessage(c2)),privateKey)};
  await admin.query('REVOKE INSERT ON draels_wallet_demo.sessions FROM draels_wallet_app');
  try{await assert.rejects(login(p2),{code:'42501'});}
  finally{await admin.query('GRANT INSERT ON draels_wallet_demo.sessions TO draels_wallet_app');}
  assert.equal((await admin.query('SELECT consumed_at FROM draels_wallet_demo.challenges WHERE nonce=$1',[c2.nonce])).rows[0].consumed_at,null);
  assert.ok(await login(p2));
 }finally{await pool.end();await admin.end();}
});
