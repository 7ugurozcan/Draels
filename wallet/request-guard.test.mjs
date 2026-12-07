import test from 'node:test';
import assert from 'node:assert/strict';
import {allowDemoMutation} from './request-guard.mjs';
const origin='https://demo.example';
const request={method:'POST',origin,contentType:'application/json; charset=utf-8',fetchSite:'same-origin'};
test('trusted same-origin JSON POST accepted',()=>assert.equal(allowDemoMutation(request,origin),true));
test('missing, null and foreign origins rejected',()=>{
 for(const value of [undefined,'null','https://evil.example',origin+'.evil.example']) assert.equal(allowDemoMutation({...request,origin:value},origin),false);
});
test('unsafe methods, simple content types and cross-site metadata rejected',()=>{
 for(const patch of [{method:'GET'},{contentType:'text/plain'},{contentType:'application/x-www-form-urlencoded'},{fetchSite:'cross-site'},{fetchSite:'same-site'}]) assert.equal(allowDemoMutation({...request,...patch},origin),false);
});
test('invalid trusted configuration rejected',()=>{
 for(const value of [undefined,'http://demo.example',origin+'/path',origin+'/']) assert.equal(allowDemoMutation(request,value),false);
});
