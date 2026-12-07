import {readWalletPreviewConfig} from './preview-config.mjs';
import {createPostgresDemoStore} from './postgres-store.mjs';
import {createDemoWriter} from './postgres-write.mjs';
import {createSessionHandler} from './session-handler.mjs';
import {createWalletHttpAdapter} from './http-adapter.mjs';
// Inject a connected client from a server-only caller. No provisioning or migration.
export async function createWalletRuntime({client,env=process.env,expectedOrigin}={}){
 const config=readWalletPreviewConfig(env);
 if(!config) return null;
 const origin=new URL(expectedOrigin);
 if(origin.protocol!=='https:'||origin.origin!==expectedOrigin) throw new Error('Invalid wallet origin');
 const {rows}=await client.query('SELECT current_database() AS db');
 if(rows.length!==1||rows[0].db!=='draels_wallet_demo') throw new Error('Unexpected wallet database');
 const handle=createSessionHandler({store:createPostgresDemoStore(client),writer:createDemoWriter(client),expectedOrigin});
 return createWalletHttpAdapter({handle,env});
}
