'use strict';
const {createLiveReplay}=require('../lib/sports-live-replay.js');
const {statisticsRows}=require('../lib/football-match-stats.js');

function demoFootballStats(){
 const replay=createLiveReplay({ttlMs:{footballStats:15000}});
 const m={source:'demo',eventId:'football-stats-example',startsAt:10000};
 const frames=[];
 const show=at=>{
  const {fixture,streams}=replay.snapshot('demo:football-stats-example',at);
  const output=streams.footballStats;
  frames.push({at,score:[fixture.homeScore,fixture.awayScore],state:output.state,match:statisticsRows(output.data,'match'),firstHalf:statisticsRows(output.data,'firstHalf')});
 };
 replay.ingest({...m,channel:'score',revision:1,phase:'scheduled',observedAt:9000},9000);show(9000);
 replay.ingest({...m,channel:'score',revision:2,phase:'live',observedAt:10000,homeScore:0,awayScore:0},10000);
 replay.ingest({...m,channel:'footballStats',revision:1,observedAt:20000,periods:{
  match:{home:{shots:2,shotsOnTarget:1,possessionPct:48,passes:80,passesCompleted:66},away:{shots:0,possessionPct:52}},
  firstHalf:{home:{shots:2},away:{shots:0}}
 }},20000);
 show(20000);show(35000);
 replay.ingest({...m,channel:'footballStats',revision:2,observedAt:36000,periods:{
  match:{home:{shots:3,shotsOnTarget:1},away:{shots:1,shotsOnTarget:0}},
  firstHalf:{home:{shots:3},away:{shots:1}}
 }},36000);show(36000);
 return {mode:'synthetic_offline',matchKey:'Football|Arsenal|Chelsea',frames};
}
if(require.main===module)console.log(JSON.stringify(demoFootballStats(),null,2));
module.exports={demoFootballStats};
