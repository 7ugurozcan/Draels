import test from 'node:test';
import assert from 'node:assert/strict';
import {assertDisabledPreview} from './preview-smoke.mjs';
const headers=new Headers({'cache-control':'no-store','content-type':'application/json'});
test('disabled preview contract',()=>assert.equal(assertDisabledPreview({status:404,headers,body:{ok:false}}),true));
test('reject generic or leaked response',()=>{
 assert.throws(()=>assertDisabledPreview({status:404,headers:new Headers(),body:{ok:false}}));
 assert.throws(()=>assertDisabledPreview({status:404,headers,body:{ok:false,secret:'fixture'}}));
});
