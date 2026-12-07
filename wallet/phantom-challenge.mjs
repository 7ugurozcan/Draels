import {randomBytes,createPublicKey,verify} from 'node:crypto';
const alphabet='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
function publicKey(address){
 if(typeof address!=='string'||!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address)) throw new Error('Invalid address');
 let n=0n; for(const c of address)n=n*58n+BigInt(alphabet.indexOf(c));
 const hex=n.toString(16); const bytes=n===0n?Buffer.alloc(0):Buffer.from(hex.padStart(Math.ceil(hex.length/2)*2,'0'),'hex');
 const raw=Buffer.concat([Buffer.alloc(address.match(/^1*/)[0].length),bytes]);
 if(raw.length!==32)throw new Error('Invalid address');
 return createPublicKey({key:Buffer.concat([Buffer.from('302a300506032b6570032100','hex'),raw]),format:'der',type:'spki'});
}
export function createChallenge({address,origin,now=Date.now()}){
 publicKey(address);
 const url=new URL(origin);
 if(url.protocol!=='https:'||url.origin!==origin||!Number.isSafeInteger(now)||now<0||now>Number.MAX_SAFE_INTEGER-300000)throw new Error('Invalid challenge context');
 return Object.freeze({address,origin,nonce:randomBytes(32).toString('hex'),issuedAt:now,expiresAt:now+300000});
}
export function challengeMessage(c){
 return ['Draels DEMO wallet ownership','No transaction or payment is authorized.',c.origin,c.address,c.nonce,String(c.issuedAt),String(c.expiresAt)].join('\n');
}
// Trusted server-side challenge record only. Caller must atomically consume nonce before issuing a session.
export function verifyChallenge({challenge:c,address,origin,signature,now=Date.now()}){
 try{
 if(!c||c.address!==address||c.origin!==origin||new URL(origin).origin!==origin||!origin.startsWith('https://')||! /^[a-f0-9]{64}$/.test(c.nonce)||!Number.isSafeInteger(c.issuedAt)||!Number.isSafeInteger(c.expiresAt)||c.expiresAt-c.issuedAt!==300000||!Number.isSafeInteger(now)||now<c.issuedAt||now>=c.expiresAt||!(signature instanceof Uint8Array)||signature.length!==64)return false;
 return verify(null,Buffer.from(challengeMessage(c)),publicKey(address),signature);
 }catch{return false;}
}
