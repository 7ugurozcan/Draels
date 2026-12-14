'use strict';
const {createLiveReplay}=require('../lib/sports-live-replay.js');

function demoFeedHealth(){
 const replay=createLiveReplay({ttlMs:{odds:10}});
 const event={source:'demo',eventId:'health-example'};
 const key='demo:health-example';
 const odds=(revision,observedAt,receivedAt,decimal)=>replay.ingest({...event,channel:'odds',revision,observedAt,
  status:'open',phase:'live',prices:[{id:'home',decimal}]},receivedAt);
 replay.ingest({...event,channel:'score',revision:1,observedAt:100,startsAt:10,phase:'live',homeScore:0,awayScore:0},100);
 odds(1,100,103,2.01);
 const fresh=replay.diagnostics(key,103).odds;
 odds(1,109,110,2.01);
 const stale=replay.diagnostics(key,112).odds;
 odds(2,113,115,1.99);
 const recovered=replay.diagnostics(key,115).odds;
 return {mode:'synthetic_offline',fresh,stale,recovered};
}

if(require.main===module)console.log(JSON.stringify(demoFeedHealth(),null,2));
module.exports={demoFeedHealth};
