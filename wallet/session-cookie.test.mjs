import test from 'node:test';
import assert from 'node:assert/strict';
import {sessionCookie,clearSessionCookie,readSessionCookie} from './session-cookie.mjs';
const token='a'.repeat(64), name='__Host-draels-demo';
test('secure host-only session cookie',()=>{
 assert.equal(sessionCookie(token),name+'='+token+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=1800');
 assert.throws(()=>sessionCookie('bad; injection'),TypeError);
});
test('clear cookie uses same scope',()=>assert.equal(clearSessionCookie(),name+'=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0'));
test('read only one valid cookie',()=>{
 assert.equal(readSessionCookie('other=1; '+name+'='+token),token);
 for(const h of [undefined,name+'=bad',name+'='+token+'; '+name+'='+token,'x'.repeat(8193),name]) assert.equal(readSessionCookie(h),null);
});
