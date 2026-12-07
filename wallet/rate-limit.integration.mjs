import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import pg from 'pg';
import {createRateLimiter} from './rate-limit.mjs';
test('shared quota concurrent requests and restricted grants',{skip:process.env.WALLET_CI!=='1'},async()=>{
 const clients=Array.from({length:12},()=>new pg.Client({host:'127.0.0.1',user:'wallet_ci',database:'wallet_ci'}));
 try{
  await Promise.all(clients.map(async c=>{await c.connect();await c.query('SET ROLE draels_wallet_app');await c.query('BEGIN');}));
  // Freeze statement time indirectly by avoiding a minute boundary before dispatch.
  await Promise.all(clients.map(c=>c.query('COMMIT')));
  const secret=randomBytes(32);
  const make=(client,scope)=>createRateLimiter({client,secret,scope,resolveIdentity:()=> 'fixture'});
  const start=Number((await clients[0].query('SELECT extract(epoch FROM clock_timestamp()) * 1000 AS now')).rows[0].now);
  if(start%60000>55000)await new Promise(r=>setTimeout(r,60000-start%60000+100));
  const results=await Promise.all(clients.map(c=>make(c,'login')({})));
  assert.equal(results.filter(Boolean).length,5);
  assert.equal(await make(clients[0],'login')({}),false);
  assert.equal(await make(clients[0],'challenge')({}),true);
  await assert.rejects(clients[0].query('DELETE FROM draels_wallet_demo.rate_limits'),{code:'42501'});
  await assert.rejects(clients[0].query("UPDATE draels_wallet_demo.rate_limits SET scope='challenge'"),{code:'42501'});
 }finally{await Promise.allSettled(clients.map(c=>c.end()));}
});
