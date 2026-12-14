'use strict';
const {createLiveReplay}=require('../lib/sports-live-replay.js');
const {compareTimelines}=require('../lib/football-match-events.js');

function demoFootballTimeline(){
 const replay=createLiveReplay();
 const event={source:'demo',eventId:'var-example'};
 const key='demo:var-example';
 const started=60000;
 const goal={id:'goal-1',kind:'goal',side:'home',period:'second_half',minute:62,order:1,decision:'under_review'};
 const review={id:'var-1',kind:'var_review',side:'home',period:'second_half',minute:62,order:2,decision:'reviewing',relatedEventId:goal.id};
 const score=(revision,observedAt,homeScore)=>replay.ingest({...event,revision,observedAt,startsAt:started,
  channel:'score',phase:'live',homeScore,awayScore:0},observedAt);
 const feed=(revision,observedAt,events)=>replay.ingest({...event,revision,observedAt,startsAt:started,
  channel:'events',coverage:'complete',events},observedAt);
 const card={id:'card-1',kind:'yellow_card',side:'away',period:'second_half',minute:63,order:3,
  player:{id:'away-6',name:'Demo midfielder'}};
 const substitution={id:'sub-1',kind:'substitution',side:'home',period:'second_half',minute:63,order:4,
  player:{id:'home-8',name:'Demo starter'},replacement:{id:'home-18',name:'Demo substitute'}};
 const frames=[];let previous=null;
 function capture(at){
  const {fixture,streams}=replay.snapshot(key,at);
  const data=streams.events.data;
  frames.push({key,at,score:[fixture.homeScore,fixture.awayScore],state:streams.events.state,events:data?.events??null,
   delta:compareTimelines(previous,data)});
  previous=data;
 }
 score(1,started,0);capture(started);
 score(2,3700000,1);feed(1,3700001,[goal,review]);capture(3700001);
 score(3,3700010,0);
 feed(2,3700011,[{...goal,decision:'overturned'},{...review,decision:'overturned'}]);capture(3700011);
 feed(3,3760000,[{...goal,decision:'overturned'},{...review,decision:'overturned'},card,substitution]);capture(3760000);
 capture(3790000);
 return {mode:'synthetic_offline',matchKey:'Football|Arsenal|Chelsea',frames};
}

if(require.main===module)console.log(JSON.stringify(demoFootballTimeline(),null,2));
module.exports={demoFootballTimeline};
