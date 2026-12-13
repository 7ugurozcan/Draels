'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const d=require('../sports-match-preview/match-data');
test('both match links and each deep-linked tab resolve',()=>{
 for(const match of ['live','pre']) for(const [tab] of d.tabs) assert.deepEqual(d.readState('?match='+match+'&tab='+tab),{match,tab});
 assert.deepEqual(d.readState('?match=no&tab=constructor'),{match:'live',tab:'overview'});
});
test('pre-match lacks official lineup and live stats, and live has two elevens',()=>{
 const {pre,live}=d.matches;
 assert.equal(pre.home.players.length+pre.away.players.length+pre.stats.length,0);
 for(const t of [live.home,live.away]){
  assert.equal(t.players.length,11);
  assert.equal(t.system.split('-').map(Number).reduce((sum,n)=>sum+n,0),10);
 }
});
test('simulate suspension, score change, stale status and reconnect',()=>{
 assert.deepEqual(d.frames.map(f=>f.market),['open','suspended','open','stale','open']);
 assert.deepEqual(d.state(0).score,[2,1]);
 assert.deepEqual(d.state(2).score,[2,2]);
 assert.equal(d.getMarkets('live',3).status,'stale');
 assert.equal(d.getMarkets('live',4).status,'open');
 assert.equal(d.getMarkets('pre',3).status,'pre');
});
test('finished first-half and both-teams-to-score sample markets have no selectable live options',()=>{
 const games=d.getMarkets('live',0).groups.filter(m=>m.closed);
 assert.equal(games.length,2);
 assert.ok(games.every(g=>g.options.length===0));
});
