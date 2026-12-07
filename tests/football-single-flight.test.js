const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createSingleFlight}=require('../lib/football-single-flight');
test('same key shares pending work; settled requests reload',async()=>{
 const run=createSingleFlight();let calls=0;
 const load=async()=>++calls;
 const a=run('fixtures',load),b=run('fixtures',load);
 assert.equal(a,b);assert.deepEqual(await Promise.all([a,b]),[1,1]);
 assert.equal(await run('fixtures',load),2);
});
test('different keys remain independent',async()=>{
 const run=createSingleFlight();
 assert.deepEqual(await Promise.all([run('a',()=>1),run('b',()=>2)]),[1,2]);
});
test('rejected requests are removed',async()=>{
 const run=createSingleFlight();
 await assert.rejects(run('a',()=>{throw Error('mock')}));
 assert.equal(await run('a',()=>3),3);
});
