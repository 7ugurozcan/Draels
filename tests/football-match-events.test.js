'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {normalizeFootballEvents,compareTimelines}=require('../lib/football-match-events.js');
const {createLiveReplay}=require('../lib/sports-live-replay.js');

const goal={id:'g1',order:1,kind:'goal',period:'first_half',minute:45,addedMinute:2,side:'home',decision:'under_review'};
const review={id:'v1',order:2,kind:'var_review',period:'first_half',minute:45,addedMinute:2,relatedEventId:'g1'};
const sub={id:'s1',order:3,kind:'substitution',period:'second_half',minute:57,side:'away',
 player:{id:'x',name:'Outgoing'},replacement:{id:'y',name:'Incoming'}};
const timeline=(events,coverage='complete',startsAt=60)=>normalizeFootballEvents({events,coverage,startsAt});
test('period, stoppage and explicit sequence determine a deterministic timeline',()=>{
 const row=timeline([sub,review,goal]);
 assert.deepEqual(row.events.map(event=>event.id),['g1','v1','s1']);
 assert.equal(row.events[0].addedMinute,2);
 assert.equal(row.events[2].replacement.id,'y');
 assert.equal(row.events[1].side,null);
 assert.equal(timeline([{...goal,minute:32}]),null);
 assert.equal(timeline([{...sub,replacement:sub.player}]),null);
 assert.equal(timeline([goal,{...review,order:1}]),null);
});
test('a shootout kick is distinct from a goal or an invented match minute',()=>{
 const penalty={id:'p1',kind:'shootout_kick',period:'shootout',order:5,side:'away',decision:'scored'};
 assert.equal(timeline([penalty]).events[0].kind,'shootout_kick');
 assert.equal(timeline([{...penalty,minute:120}]),null);
 assert.equal(timeline([{...goal,period:'shootout',minute:null,addedMinute:0}]),null);
});
test('normalization preserves missing and cancelled data without guessing goal counts',()=>{
 const prev=timeline([goal,review]);
 const next=timeline([{...goal,decision:'overturned'},sub]);
 assert.deepEqual(compareTimelines(prev,next),{added:['s1'],changed:['g1'],removed:['v1']});
 assert.deepEqual(compareTimelines(prev,timeline([sub],'partial')),{added:['s1'],changed:[],removed:[]});
 assert.deepEqual(compareTimelines(prev,timeline([sub],'complete',100)),{added:[],changed:[],removed:[]});
 assert.doesNotThrow(()=>compareTimelines(null,next));
 assert.doesNotThrow(()=>compareTimelines(null,null));
});
test('replay rejects conflicting event revisions and never computes the official score from the timeline',()=>{
 const replay=createLiveReplay({ttlMs:{events:10}});
 const src={source:'demo',eventId:'timeline'};
 const score=(revision,observedAt,phase,startsAt=60)=>
  replay.ingest({...src,channel:'score',revision,observedAt,phase,startsAt,homeScore:0,awayScore:0},observedAt);
 const feed=(revision,observedAt,events,startsAt=60)=>
  replay.ingest({...src,channel:'events',revision,observedAt,coverage:'complete',events,startsAt},observedAt);
 score(1,60,'live');
 assert.equal(feed(1,61,[goal,review]),'added');
 assert.deepEqual(replay.snapshot('demo:timeline',61).streams.events.data.events.map(e=>e.id),['g1','v1']);
 assert.equal(replay.snapshot('demo:timeline',61).fixture.homeScore,0);
 assert.equal(feed(1,62,[review,goal]),'duplicate');
 assert.equal(feed(1,63,[review]),'conflict');
 assert.equal(replay.snapshot('demo:timeline',63).streams.events.state,'conflict');
 assert.equal(replay.snapshot('demo:timeline',63).streams.events.data,null);
 assert.equal(feed(2,65,[{...goal,decision:'overturned'},review]),'updated');
 assert.equal(replay.snapshot('demo:timeline',75).streams.events.state,'stale');
 assert.equal(replay.snapshot('demo:timeline',75).streams.events.data,null);
 score(2,77,'finished');
 assert.equal(replay.snapshot('demo:timeline',77).streams.events.state,'stale');
 assert.equal(replay.snapshot('demo:timeline',77).streams.events.data.events[0].decision,'overturned');
 score(3,79,'live',88);
 assert.equal(replay.snapshot('demo:timeline',79).streams.events.state,'awaiting_context');
});

test('synthetic VAR trace changes the score via score revisions, not event arithmetic',()=>{
 const {demoFootballTimeline}=require('../scripts/replay-football-timeline.js');
 const demo=demoFootballTimeline();
 assert.equal(demo.mode,'synthetic_offline');
 assert.deepEqual(demo.frames.map(x=>x.score),[[0,0],[1,0],[0,0],[0,0],[0,0]]);
 assert.equal(demo.frames[0].events,null);
 assert.deepEqual(demo.frames[2].delta.changed,['goal-1','var-1']);
 assert.deepEqual(demo.frames[3].delta.added,['card-1','sub-1']);
 assert.equal(demo.frames[4].events,null);
});
