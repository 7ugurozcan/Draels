'use strict';
const {createFootballResultLedger}=require('../lib/football-result-summary.js');
function demoFootballResults(){
 const ledger=createFootballResultLedger(), key='demo:result-example';
 const row={source:'demo',eventId:'result-example',phase:'finished',
  regulation:[1,1],halfTime:[1,1],extraTimeTotal:[2,2],shootout:[4,3]};
 const frames=[];
 for(const [revision, status, changes] of [[1,'provisional',{}],[2,'official',{}],
  [3,'corrected',{regulation:[2,1]}],
  [4,'withdrawn',{regulation:null,halfTime:null,extraTimeTotal:null,shootout:null}]]){
  const accepted=ledger.ingest({...row,...changes,revision,status,observedAt:100+revision});
  if(!['added','updated'].includes(accepted))throw new Error('Rejected demo revision: '+accepted);
  frames.push({key,...ledger.summary(key)});
 }
 return {mode:'synthetic_offline',frames};
}
if(require.main===module) console.log(JSON.stringify(demoFootballResults(),null,2));
module.exports={demoFootballResults};
