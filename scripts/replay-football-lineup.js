'use strict';
const {createLiveReplay}=require('../lib/sports-live-replay.js');

function runLineupDemo(){
  const replay=createLiveReplay();
  const event={source:'demo',eventId:'match-001'};
  const score=(revision,observedAt,phase)=>replay.ingest({...event,channel:'score',revision,observedAt,
    startsAt:60000,phase,...(phase==='live'?{homeScore:0,awayScore:0,minute:0}:{})},observedAt);
  const players=(side,roles,first)=>roles.map((position,i)=>({id:side+'-'+(i+first),
    name:'Demo '+side+' '+(i+first),shirtNumber:i+first,position}));
  const lineup=(channel,revision,observedAt,status,side,formation,mids,fwds)=>
    replay.ingest({...event,channel,revision,observedAt,startsAt:60000,status,publishedAt:observedAt,
      ...(status==='withdrawn'?{}:{formation,starters:players(side,['GK','DF','DF','DF','DF',
        ...Array(mids).fill('MF'),...Array(fwds).fill('FW')],1),bench:players(side,['GK','DF','MF','FW'],12)})},observedAt);
  const frames=[];
  const capture=at=>{
    const {fixture,streams}=replay.snapshot('demo:match-001',at);
    const side=stream=>({state:stream.state,roster:['confirmed','projected'].includes(stream.state)?stream.data:null});
    frames.push({phase:fixture.phase,home:side(streams.homeLineup),away:side(streams.awayLineup)});
  };
  score(1,57000,'scheduled');
  lineup('homeLineup',1,57500,'confirmed','Arsenal','4-3-3',3,3);
  lineup('awayLineup',1,58000,'projected','Chelsea','4-4-2',4,2);
  capture(58000);
  score(2,60000,'live');
  capture(60000);
  lineup('awayLineup',2,60900,'confirmed','Chelsea','4-4-2',4,2);
  capture(61000);
  lineup('awayLineup',3,62000,'withdrawn','Chelsea');
  capture(62000);
  return {mode:'synthetic_offline',matchKey:'Football|Arsenal|Chelsea',frames};
}
if(require.main===module)console.log(JSON.stringify(runLineupDemo(),null,2));
module.exports={runLineupDemo};
