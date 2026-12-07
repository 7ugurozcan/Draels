import {SESSION_TTL_MS} from './model.mjs';
const NAME='__Host-draels-demo';
const ATTR='Path=/; Secure; HttpOnly; SameSite=Strict';
export function sessionCookie(token) {
 if(typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token)) throw new TypeError('Invalid token');
 return NAME+'='+token+'; '+ATTR+'; Max-Age='+SESSION_TTL_MS/1000;
}
export function clearSessionCookie(){return NAME+'=; '+ATTR+'; Max-Age=0';}
export function readSessionCookie(header){
 if(typeof header!=='string'||header.length>8192) return null;
 const matches=header.split(';').map(x=>x.trim()).filter(x=>x.split('=')[0]===NAME);
 if(matches.length!==1) return null;
 const token=matches[0].slice(NAME.length+1);
 return /^[a-f0-9]{64}$/.test(token)?token:null;
}
