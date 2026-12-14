'use strict';
const {createLiveReplay}=require('../lib/sports-live-replay.js');
const {statisticsRows}=require('../lib/football-match-stats.js');
const {runLineupDemo}=require('./replay-football-lineup.js');

function runUnifiedFootballDemo(){
  const replay=createLiveReplay({ttlMs:{odds:10000,homeLineup:6000000,awayLineup:6000000}});
  const event={source:'demo',eventId:'unified-football',startsAt:60000};
  const canonicalKey='demo:unified-football';
  const revisions=new Map();
  const send=(channel,observedAt,fields)=>{
    const revision=(revisions.get(channel)??0)+1;
    const status=replay.ingest({...event,channel,observedAt,revision,...fields},observedAt);
    if(!['added','updated'].includes(status))throw new Error(channel+': '+status);
    revisions.set(channel,revision);
  };
  const examples=runLineupDemo().frames;
  const roster=(channel,at,template)=>{
    const {status,formation,starters,bench}=template;
    send(channel,at,{status,formation,starters,bench,publishedAt:at});
  };
  const score=(t,phase,minute=null,homeScore=null,awayScore=null)=>send('score',t,{phase,minute,homeScore,awayScore});
  const odds=(t,phase,decimal)=>send('odds',t,{phase,status:decimal===null?'suspended':'open',
    prices:decimal===null?[]:[{id:'home-win',decimal}]});
  const events=(t,data)=>send('events',t,{coverage:'complete',events:data});
  const stats=(t,homeShots,awayShots)=>send('footballStats',t,{periods:{
    match:{home:{shots:homeShots},away:{shots:awayShots}},
    firstHalf:{home:{shots:2},away:{shots:1}}
  }});
  const frames=[];
  function capture(id,at){
    const {fixture,streams}=replay.snapshot(canonicalKey,at);
    const lineup=stream=>({state:stream.state,roster:['confirmed','projected'].includes(stream.state)?stream.data:null});
    frames.push({id,at,phase:fixture.phase,
      minute:streams.score.data?.minute??null,score:[fixture.homeScore,fixture.awayScore],
      scoreState:streams.score.state,
      odds:{state:streams.odds.state,homeWin:streams.odds.data?.prices[0]?.decimal??null},
      lineup:{home:lineup(streams.homeLineup),away:lineup(streams.awayLineup)},
      timeline:{state:streams.events.state,events:streams.events.data?.events??null},
      stats:{state:streams.footballStats.state,match:statisticsRows(streams.footballStats.data,'match'),
        firstHalf:statisticsRows(streams.footballStats.data,'firstHalf')}});
  }
  score(57000,'scheduled');
  roster('homeLineup',57500,examples[0].home.roster);
  roster('awayLineup',58000,examples[0].away.roster);
  odds(58500,'scheduled',2.05);
  capture('pre_match',58500);
  score(60000,'live',0,0,0);capture('kickoff',60000);
  roster('awayLineup',61000,examples[2].away.roster);
  score(660000,'live',10,0,0);
  odds(660001,'live',2.1);events(660002,[]);
  send('footballStats',660003,{periods:{match:{home:{shots:1},away:{shots:0}},firstHalf:{home:{shots:1},away:{shots:0}}}});
  capture('live',660003);
  const goal={id:'g1',kind:'goal',side:'home',period:'second_half',minute:62,order:1,
    decision:'under_review',player:{id:'Arsenal-10',name:'Demo Arsenal 10'}};
  const varReview={id:'v1',kind:'var_review',side:'home',period:'second_half',minute:62,order:2,
    decision:'reviewing',relatedEventId:'g1'};
  const reviewed=[{...goal,decision:'overturned'},{...varReview,decision:'overturned'}];
  score(3780000,'live',62,1,0);odds(3780001,'live',null);
  events(3780002,[goal,varReview]);stats(3780003,4,2);
  capture('goal_under_review',3780003);
  score(3790000,'live',62,0,0);
  events(3790001,reviewed);stats(3790002,4,2);
  capture('var_overturn',3790002);
  odds(3790003,'live',2.15);capture('market_reopened',3790003);
  capture('feed_interrupted',3820002);
  score(3900000,'live',64,0,0);odds(3900001,'live',2.22);
  events(3900002,reviewed);stats(3900003,5,2);capture('feed_recovered',3900003);
  const winner={...goal,id:'g2',minute:82,order:3,decision:'confirmed'};
  score(5460000,'finished',90,1,0);
  events(5460001,[...reviewed,winner]);stats(5460002,8,4);
  capture('final',5460002);
  return {mode:'synthetic_offline',matchKey:'Football|Arsenal|Chelsea',canonicalKey,frames};
}

if(require.main===module)console.log(JSON.stringify(runUnifiedFootballDemo()));
module.exports={runUnifiedFootballDemo};
