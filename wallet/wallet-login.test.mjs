import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import {createChallenge,challengeMessage} from './phantom-challenge.mjs';
import {createWalletLogin} from './wallet-login.mjs';
import {hashToken} from './model.mjs';
function fixture({linked=true,fail=false}={}){
 const {publicKey,privateKey}=generateKeyPairSync('ed25519');
 const raw=publicKey.export({format:'der',type:'spki'}).subarray(-32);
 const alphabet='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
 let n=BigInt('0x'+raw.toString('hex')),address='';
 while(n){address=alphabet[Number(n%58n)]+address;n/=58n;}
 for(const b of raw){if(b!==0)break;address='1'+address;}
 const origin='https://demo.example',now=1000000,c=createChallenge({address,origin,now});
 const calls=[];let params;
 const client={async query(sql,p){
  calls.push(sql.split(' ')[0]);
  if(sql.startsWith('SELECT nonce'))return {rows:[{nonce:c.nonce,address,origin,issued_at:c.issuedAt,expires_at:c.expiresAt}]};
  if(sql.startsWith('UPDATE'))return {rowCount:1};
  if(sql.startsWith('SELECT u.id'))return {rows:linked?[{id:'10000000-0000-4000-8000-000000000001',mode:'demo'}]:[]};
  if(sql.startsWith('INSERT')){if(fail)throw Error('fixture failure');params=p;return {rowCount:1};}
  return {};
 },release(){calls.push('release');}};
 return {login:createWalletLogin({pool:{connect:async()=>client},expectedOrigin:origin,clock:()=>now}),payload:{nonce:c.nonce,address,signature:sign(null,Buffer.from(challengeMessage(c)),privateKey)},calls,params:()=>params};
}
test('verified linked wallet commits hashed session',async()=>{
 const f=fixture(),s=await f.login(f.payload);
 assert.equal(f.params()[2],hashToken(s.token));
 assert.deepEqual(f.calls,['BEGIN','SELECT','UPDATE','SELECT','INSERT','COMMIT','release']);
});
test('invalid signature rolls back before session creation',async()=>{
 const f=fixture();assert.equal(await f.login({...f.payload,signature:Buffer.alloc(64)}),null);
 assert.deepEqual(f.calls,['BEGIN','SELECT','ROLLBACK','release']);
});
test('unlinked wallet rolls back',async()=>{
 const f=fixture({linked:false});assert.equal(await f.login(f.payload),null);
 assert.deepEqual(f.calls,['BEGIN','SELECT','UPDATE','SELECT','ROLLBACK','release']);
});
test('session insert failure rolls back nonce transaction',async()=>{
 const f=fixture({fail:true});await assert.rejects(f.login(f.payload),/fixture failure/);
 assert.deepEqual(f.calls,['BEGIN','SELECT','UPDATE','SELECT','INSERT','ROLLBACK','release']);
});
