import test from 'node:test';
import assert from 'node:assert/strict';
import {withWalletConnection} from './connection.mjs';
const env={VERCEL_ENV:'preview',WALLET_DEMO_ENABLED:'1',WALLET_DEMO_DATABASE_URL:'postgresql://draels_wallet_app:fake@db.example/draels_wallet_demo?sslmode=verify-full'};
const expectedOrigin='https://demo.example';
function fixture(role='draels_wallet_app'){
 const events=[];
 class Client{
  constructor(options){events.push('construct');assert.equal(options.ssl.rejectUnauthorized,true);assert.equal(options.database,'draels_wallet_demo')}
  async connect(){events.push('connect')}
  async query(sql){return {rows:[sql.includes('current_user')?{role,login:role}:{db:'draels_wallet_demo'}]}}
  async end(){events.push('end')}
 }
 return {Client,events};
}
test('production never constructs client',async()=>{
 const f=fixture();assert.equal(await withWalletConnection({...f,env:{...env,VERCEL_ENV:'production'},expectedOrigin},()=>assert.fail()),null);assert.deepEqual(f.events,[]);
});
test('connection closes after operation',async()=>{
 const f=fixture();assert.equal(await withWalletConnection({...f,env,expectedOrigin},async respond=>(await respond(new Request(expectedOrigin),'session')).status),401);assert.deepEqual(f.events,['construct','connect','end']);
});
test('wrong role rejected and connection closed',async()=>{
 const f=fixture('admin');await assert.rejects(withWalletConnection({...f,env,expectedOrigin},()=>assert.fail()),/Unexpected wallet role/);assert.equal(f.events.at(-1),'end');
});
test('unexpected URL options rejected before connecting',async()=>{
 const f=fixture();await assert.rejects(withWalletConnection({...f,env:{...env,WALLET_DEMO_DATABASE_URL:env.WALLET_DEMO_DATABASE_URL+'&options=bad'},expectedOrigin},()=>assert.fail()),/Unexpected connection option/);assert.deepEqual(f.events,[]);
});
