// expectedOrigin must come from trusted server configuration, never request Host.
export function allowDemoMutation({method,origin,contentType,fetchSite}={},expectedOrigin){
 let url;
 try {url=new URL(expectedOrigin)} catch {return false}
 if(url.protocol!=='https:'||url.origin!==expectedOrigin) return false;
 if(method!=='POST'||origin!==expectedOrigin) return false;
 if(fetchSite!==undefined&&fetchSite!=='same-origin') return false;
 if(typeof contentType!=='string'||contentType.split(';')[0].trim().toLowerCase()!=='application/json') return false;
 return true;
}
