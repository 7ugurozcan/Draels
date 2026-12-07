// Pure assertion helper; no network or credentials.
export function assertDisabledPreview({status,headers,body}){
 if(status!==404||headers.get('cache-control')!=='no-store'||!headers.get('content-type')?.startsWith('application/json')) throw new Error('Unexpected preview response');
 if(!body||body.ok!==false||Object.keys(body).length!==1) throw new Error('Unexpected preview body');
 return true;
}
