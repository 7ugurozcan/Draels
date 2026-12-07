const {test}=require('node:test');
const assert=require('node:assert/strict');
const {cachePolicy,TTL}=require('../lib/football-cache-policy');
for(const [kind,ttl] of Object.entries(TTL)){
 test(kind+' freshness boundaries',()=>{
  assert.equal(cachePolicy(kind,0,ttl-1),'fresh');
  assert.equal(cachePolicy(kind,0,ttl),'stale');
  assert.equal(cachePolicy(kind,0,4*ttl-1),'stale');
  assert.equal(cachePolicy(kind,0,4*ttl),'miss');
 });
}
test('invalid timestamps and kinds fail closed',()=>{
 for(const args of [['unknown',0,1],['live',2,1],['live',-1,1],['live',NaN,1],['live',0,Infinity],['toString',0,1]]) assert.equal(cachePolicy(...args),'miss');
});
