import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign,randomUUID,randomBytes} from 'node:crypto';
import pg from 'pg';
import {createWalletAuthHttp} from './auth-http.mjs';
import {hashToken} from './model.mjs';
import {readSessionCookie} from './session-cookie.mjs';
test('HTTP challenge and login through direct restricted PostgreSQL login',{skip:process.env.WALLET_CI_DIRECT!=='1'},async()=>{
 const config={host:'127.0.0.1',database:'draels_wallet_demo'};
 const admin=new pg.Client({...config,user:'wallet_ci',password:'disposable_ci_only'});
 const pool=new pg.Pool({...config,user:'draels_wallet_app',max:3});
 try{
  await admin.connect();
  const {publicKey,privateKey}=generateKeyPairSync('ed25519');
  const raw=publicKey.export({format:'der',type:'spki'}).subarray(-32);
  const alphabet='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  let n=BigInt('0x'+raw.toString('hex')),address='';
  while(n){address=alphabet[Number(n%58n)]+address;n/=58n;}
  for(const b of raw){if(b!==0)break;address='1'+address;}
  const id=randomUUID(),origin='https://demo.example';
  await admin.query('INSERT INTO draels_wallet_demo.users(id,username,created_at) VALUES ($1,$2,$3)',[id,'w_'+id.replaceAll('-','').slice(0,20),Date.now()]);
  await admin.query("INSERT INTO draels_wallet_demo.wallet_links VALUES ('solana',$1,$2,$3)",[address,id,Date.now()]);
  const handle=createWalletAuthHttp({pool,secret:randomBytes(32),resolveIdentity:()=> 'ci-fixture',expectedOrigin:origin,env:{VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'feat/account-wallet-demo',WALLET_DEMO_ENABLED:'1'}});
  const req=(body)=>new Request(origin+'/auth',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)});
  const response=await handle('challenge',req({address}));assert.equal(response.status,200);
  const c=await response.json();
  const payload={address,nonce:c.nonce,signature:sign(null,Buffer.from(c.message),privateKey).toString('hex')};
  const results=await Promise.all([handle('login',req(payload)),handle('login',req(payload))]);
  assert.deepEqual(results.map(r=>r.status).sort(),[200,401]);
  const cookie=results.find(r=>r.status===200).headers.get('set-cookie');
  assert.match(cookie,/HttpOnly/);assert.match(cookie,/SameSite=Strict/);
  const token=readSessionCookie(cookie.split(';')[0]);assert.ok(token);
  const rows=(await admin.query('SELECT token_hash FROM draels_wallet_demo.sessions WHERE user_id=$1',[id])).rows;
  assert.deepEqual(rows,[{token_hash:hashToken(token)}]);
  assert.equal((await handle('login',req(payload))).status,401);
 }finally{await pool.end();await admin.end();}
});
