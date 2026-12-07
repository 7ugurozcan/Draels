import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import {createChallengeStore} from './challenge-store.mjs';
import {challengeMessage} from './phantom-challenge.mjs';
import pg from 'pg';
test('PostgreSQL concurrent nonce consumption under restricted role',{skip:process.env.WALLET_CI!=='1'},async()=>{
 const direct=process.env.WALLET_CI_DIRECT==='1';
 const config={host:'127.0.0.1',user:direct?'draels_wallet_app':'wallet_ci',database:direct?'draels_wallet_demo':'wallet_ci'};
 const clients=[new pg.Client(config),new pg.Client(config)];
 try {
  for(const c of clients){await c.connect();if(!direct)await c.query('SET ROLE draels_wallet_app');
   const {rows:[identity]}=await c.query('SELECT current_user AS role, session_user AS login');
   assert.equal(identity.role,'draels_wallet_app');
   if(direct)assert.equal(identity.login,'draels_wallet_app');}
  const {publicKey,privateKey}=generateKeyPairSync('ed25519');
  const raw=publicKey.export({format:'der',type:'spki'}).subarray(-32);
  const alphabet='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  let n=BigInt('0x'+raw.toString('hex')),address='';
  while(n){address=alphabet[Number(n%58n)]+address;n/=58n;}
  for(const b of raw){if(b!==0)break;address='1'+address;}
  const stores=clients.map(client=>createChallengeStore({client,expectedOrigin:'https://demo.example'}));
  const challenge=await stores[0].issue(address);
  const payload={nonce:challenge.nonce,address,signature:sign(null,Buffer.from(challengeMessage(challenge)),privateKey)};
  const results=await Promise.all(stores.map(s=>s.consume(payload)));
  assert.equal(results.filter(Boolean).length,1);
  assert.equal(await stores[0].consume(payload),false);
  await assert.rejects(clients[0].query('DELETE FROM draels_wallet_demo.challenges WHERE nonce=$1',[challenge.nonce]),{code:'42501'});
  await assert.rejects(clients[0].query('UPDATE draels_wallet_demo.challenges SET address=$1 WHERE nonce=$2',[address,challenge.nonce]),{code:'42501'});
 } finally {await Promise.allSettled(clients.map(c=>c.end()));}
});
