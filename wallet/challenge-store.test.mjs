import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import {createChallengeStore} from './challenge-store.mjs';
import {challengeMessage} from './phantom-challenge.mjs';
const alphabet='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
function base58(raw){
 let n=BigInt('0x'+raw.toString('hex')),out='';
 while(n){out=alphabet[Number(n%58n)]+out;n/=58n;}
 for(const b of raw){if(b!==0)break;out='1'+out;}
 return out;
}
function fixture(){
 const {publicKey,privateKey}=generateKeyPairSync('ed25519');
 const address=base58(publicKey.export({format:'der',type:'spki'}).subarray(-32));
 let now=1000000,row,updates=0;
 const client={async query(sql,p){
  if(sql.startsWith('INSERT')){row={nonce:p[0],address:p[1],origin:p[2],issued_at:p[3],expires_at:p[4],consumed_at:null};return {rowCount:1};}
  if(sql.startsWith('SELECT'))return {rows:row&&row.nonce===p[0]&&row.consumed_at===null?[{...row}]:[]};
  if(sql.startsWith('UPDATE')){
   updates++;
   assert.match(sql,/consumed_at IS NULL/);
   assert.match(sql,/expires_at > \$2/);
   if(row.consumed_at!==null||row.nonce!==p[0]||row.issued_at>p[1]||row.expires_at<=p[1]||row.address!==p[2]||row.origin!==p[3]||row.issued_at!==p[4]||row.expires_at!==p[5])return {rowCount:0};
   row.consumed_at=p[1];return {rowCount:1};
  }
  throw Error('Unexpected query');
 }};
 const store=createChallengeStore({client,expectedOrigin:'https://demo.example',clock:()=>now});
 return {store,address,signature:c=>sign(null,Buffer.from(challengeMessage(c)),privateKey),advance:ms=>{now+=ms;},updates:()=>updates};
}
test('concurrent attempts against mock atomic update allow exactly one consumption',async()=>{
 const f=fixture(),c=await f.store.issue(f.address);
 const p={nonce:c.nonce,address:f.address,signature:f.signature(c)};
 const results=await Promise.all([f.store.consume(p),f.store.consume(p)]);
 assert.equal(results.filter(Boolean).length,1);
 assert.equal(f.updates(),2);
 assert.equal(await f.store.consume(p),false);
});
test('invalid signature and expired challenge do not reach update',async()=>{
 const f=fixture(),c=await f.store.issue(f.address);
 const p={nonce:c.nonce,address:f.address,signature:f.signature(c)};
 assert.equal(await f.store.consume({...p,signature:Buffer.alloc(64)}),false);
 f.advance(300000);
 assert.equal(await f.store.consume(p),false);
 assert.equal(f.updates(),0);
});
