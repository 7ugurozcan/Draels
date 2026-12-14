'use strict';
const {createLiveReplay}=require('../lib/sports-live-replay.js');
function runPrematchDemo(){
  const replay=createLiveReplay();
  const event={source:'demo',eventId:'prematch-clasico',startsAt:Date.parse('2026-12-14T21:00:00+03:00')};
  const canonicalKey='demo:prematch-clasico';
  const at=event.startsAt-3600000;
  function send(channel,revision,observedAt,fields){
    const result=replay.ingest({...event,channel,revision,observedAt,...fields},observedAt);
    if(!['added','updated'].includes(result))throw new Error(channel+': '+result);
  }
  const roster=(side,status)=>{
    const players=['GK','DF','DF','DF','DF','MF','MF','MF','FW','FW','FW','GK','DF','MF','FW']
      .map((position,i)=>({id:side+'-'+(i+1),name:'Demo '+side+' '+(i+1),position,shirtNumber:i+1}));
    return {status,formation:'4-3-3',starters:players.slice(0,11),bench:players.slice(11)};
  };
  const frames=[];
  function capture(id,observedAt){
    const {fixture,streams}=replay.snapshot(canonicalKey,observedAt);
    const lineup=stream=>({state:stream.state,roster:stream.data});
    frames.push({id,at:observedAt,phase:fixture.phase,minute:null,score:[fixture.homeScore,fixture.awayScore],
      scoreState:streams.score.state,
      odds:{state:streams.odds.state,homeWin:streams.odds.data?.prices[0]?.decimal??null},
      lineup:{home:lineup(streams.homeLineup),away:lineup(streams.awayLineup)},
      timeline:{state:'unavailable',events:null},
      stats:{state:'unavailable',match:null,firstHalf:null}});
  }
  send('score',1,at,{phase:'scheduled'});
  send('homeLineup',1,at+1,{...roster('Barcelona','projected'),publishedAt:at+1});
  send('odds',1,at+2,{phase:'scheduled',status:'open',prices:[{id:'home-win',decimal:2.35}]});
  capture('pre_match',at+2);
  send('homeLineup',2,at+6000,{...roster('Barcelona','confirmed'),publishedAt:at+6000});
  send('awayLineup',1,at+6001,{...roster('Madrid','confirmed'),publishedAt:at+6001});
  capture('lineup_announced',at+6001);
  return {mode:'synthetic_offline',matchKey:'Football|Barcelona|Madrid',canonicalKey,startsAt:event.startsAt,frames};
}
if(require.main===module)console.log(JSON.stringify(runPrematchDemo()));
module.exports={runPrematchDemo};
