import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import {createChallenge,challengeMessage,verifyChallenge} from './phantom-challenge.mjs';
const alphabet='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
function fixture(){
 const {publicKey,privateKey}=generateKeyPairSync('ed25519');
 const raw=publicKey.export({format:'der',type:'spki'}).subarray(-32);
 let n=BigInt('0x'+raw.toString('hex')),address='';
 while(n){address=alphabet[Number(n%58n)]+address;n/=58n;}
 for(const b of raw){if(b!==0)break;address='1'+address;}
 const origin='https://demo.example.com',now=1000;
 const challenge=createChallenge({address,origin,now});
 const signature=sign(null,Buffer.from(challengeMessage(challenge)),privateKey);
 return {challenge,address,origin,now,signature};
}
test('valid signed ownership challenge',()=>assert.equal(verifyChallenge(fixture()),true));
test('reject expiry and future issue',()=>{const f=fixture();assert.equal(verifyChallenge({...f,now:f.challenge.expiresAt}),false);assert.equal(verifyChallenge({...f,now:999}),false);});
test('reject changed origin, address, nonce and signature',()=>{const f=fixture();for(const x of [{origin:'https://other.example.com'},{address:'bad'},{challenge:{...f.challenge,nonce:'0'.repeat(64)}},{signature:Buffer.alloc(64)}])assert.equal(verifyChallenge({...f,...x}),false);});
test('unique nonce and invalid context',()=>{const f=fixture();assert.notEqual(createChallenge(f).nonce,f.challenge.nonce);assert.throws(()=>createChallenge({...f,origin:'http://demo.example.com'}));assert.throws(()=>createChallenge({...f,address:'bad'}));});
