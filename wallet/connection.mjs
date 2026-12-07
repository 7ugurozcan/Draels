import {readWalletPreviewConfig} from './preview-config.mjs';
import {createWalletRuntime} from './runtime.mjs';
// Client constructor must be supplied by trusted server code.
export async function withWalletConnection({Client,env=process.env,expectedOrigin},operation){
 const config=readWalletPreviewConfig(env);
 if(!config) return null;
 const url=new URL(config.connectionString);
 if(url.username!=='draels_wallet_app') throw new Error('Unexpected wallet role');
 if([...url.searchParams.keys()].some(k=>k!=='sslmode')) throw new Error('Unexpected connection option');
 const client=new Client({host:url.hostname,port:Number(url.port||5432),database:'draels_wallet_demo',user:'draels_wallet_app',password:decodeURIComponent(url.password),ssl:{rejectUnauthorized:true},connectionTimeoutMillis:5000,statement_timeout:5000});
 try{
  await client.connect();
  const {rows}=await client.query('SELECT current_user AS role, session_user AS login');
  if(rows.length!==1||rows[0].role!=='draels_wallet_app'||rows[0].login!=='draels_wallet_app') throw new Error('Unexpected wallet role');
  const respond=await createWalletRuntime({client,env,expectedOrigin});
  return await operation(respond);
 }finally{await client.end();}
}
