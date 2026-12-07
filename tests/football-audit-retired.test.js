const test = require('node:test');
const assert = require('node:assert/strict');
const handler = require('../api/football-audit');
test('retired audit denies every method without exposing data', () => {
  for (const method of ['GET','POST','HEAD','OPTIONS']) {
    const headers = {};
    const res = {setHeader(k,v){headers[k]=v;},status(n){this.code=n;return this;},json(body){this.body=body;return this;}};
    handler({method},res);
    assert.equal(res.code,404);
    assert.deepEqual(res.body,{ok:false});
    assert.equal(headers['Cache-Control'],'private, no-store');
  }
});
