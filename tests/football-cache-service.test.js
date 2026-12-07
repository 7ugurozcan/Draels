const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createCacheService}=require('../lib/football-cache-service');
function setup(overrides={}){
 const calls=[];
 const deps={read:async()=>({state:'miss'}),lease:{acquire:async()=>{calls.push('acquire');return {};},release:async()=>{calls.push('release');}},reserve:async()=>{calls.push('reserve');return true;},load:async()=>{calls.push('load');return [1];},publish:async()=>{calls.push('publish');return true;},...overrides};
 return {get:createCacheService(deps),calls};
}
test('fresh cache avoids upstream',async()=>{const {get,calls}=setup({read:async()=>({state:'fresh',payload:[]})});assert.equal((await get('live','all')).state,'fresh');assert.deepEqual(calls,[]);});
test('cache outage fails closed',async()=>{const {get,calls}=setup({read:async()=>{throw Error('db');}});assert.equal((await get('live','all')).state,'unavailable');assert.deepEqual(calls,[]);});
test('quota denial releases lease without loading',async()=>{const {get,calls}=setup({reserve:async()=>false});assert.equal((await get('live','all')).state,'unavailable');assert.deepEqual(calls,['acquire','release']);});
test('reservation precedes loading and publication',async()=>{const {get,calls}=setup();assert.deepEqual(await get('live','all'),{state:'fresh',payload:[1]});assert.deepEqual(calls,['acquire','reserve','load','publish','release']);});
test('failed publication returns stale fallback',async()=>{const stale={state:'stale',payload:[0]};const {get,calls}=setup({read:async()=>stale,publish:async()=>false});assert.deepEqual(await get('live','all'),stale);assert.equal(calls.at(-1),'release');});
