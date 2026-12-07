import {walletPreviewEnabled} from '../wallet/preview-gate.mjs';
import {walletReadiness} from '../wallet/readiness.mjs';
// Vercel Node function; no database connection or credentials returned.
export default async function handler(req,res){
 const response=walletReadiness({method:req.method},walletPreviewEnabled()?process.env:{});
 res.statusCode=response.status;
 for(const [key,value] of response.headers) res.setHeader(key,value);
 res.end(await response.text());
}
