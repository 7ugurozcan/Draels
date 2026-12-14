'use strict';
const {createFixtureIndex}=require('../lib/sports-fixture-index.js');
const {createFixtureDirectory}=require('../lib/sports-fixture-directory.js');
const {createProgrammeCards}=require('../lib/sports-programme-cards.js');
const {createFootballResultLedger}=require('../lib/football-result-summary.js');
const {runUnifiedFootballDemo}=require('./replay-football-unified.js');
const {runPrematchDemo}=require('./replay-football-prematch.js');

const definitions=[
  {slug:'london',eventId:'unified-football',home:{id:'arsenal',name:'Arsenal'},away:{id:'chelsea',name:'Chelsea'},
    competition:{id:'demo-league',name:'Demo League'}},
  {slug:'clasico',eventId:'prematch-clasico',home:{id:'barcelona',name:'Barcelona'},away:{id:'madrid',name:'Madrid'},
    competition:{id:'demo-iberian-league',name:'Demo Iberian League'}}
];
const checkpoints=[['before_kickoff','pre_match'],['in_play','live'],['full_time','final']];

function buildLinkedProgramme({london=runUnifiedFootballDemo(),scheduled=runPrematchDemo()}={}){
  const index=createFixtureIndex(),directory=createFixtureDirectory(),results=createFootballResultLedger();
  const packs=[london,scheduled];
  const source='demo';
  const check=(value,expected,field)=>{if(value!==expected)throw new Error('Invalid '+field);};
  for(const [i,definition] of definitions.entries()){
    const {eventId,home,away,competition}=definition,bundle=packs[i];
    check(bundle.mode,'synthetic_offline','demo mode');
    check(bundle.matchKey,['Football',home.name,away.name].join('|'),'match label');
    check(bundle.canonicalKey,source+':'+eventId,'canonical fixture');
    check(directory.ingest({source,eventId,home,away,competition,sport:'football',revision:1}),'added','directory entry');
  }
  const startsAt=scheduled.startsAt-7200000;
  const kickoff=london.frames.find(f=>f.id==='kickoff');
  check(kickoff?.phase,'live','kickoff phase');
  const projector=createProgrammeCards(index,directory,{footballResults:results});
  const snapshots={};
  for(const [i,[checkpoint,frameId]] of checkpoints.entries()){
    const frame=london.frames.find(f=>f.id===frameId);
    const future=scheduled.frames.find(f=>f.id==='pre_match');
    const now=startsAt+frame.at-kickoff.at;
    const applicable=i===0?'scheduled':i===1?'live':'finished';
    check(frame.phase,applicable,'fixture phase');
    check(future.phase,'scheduled','scheduled example phase');
    if(now>=scheduled.startsAt)throw new Error('Scheduled fixture already passed kickoff');
    for(const [j,definition] of definitions.entries()){
      if(i&&j===1)continue;
      const {eventId}=definition;
      const selected=j===0?frame:future;
      const [homeScore,awayScore]=selected.score;
      check(index.ingest({source,eventId,revision:i+1,phase:selected.phase,startsAt:j===0?startsAt:scheduled.startsAt,homeScore,awayScore}),
        i?'updated':'added','index fixture');
    }
    if(frame.phase==='finished'){
      check(results.ingest({source,eventId:definitions[0].eventId,revision:1,phase:'finished',
        observedAt:now,status:'official',regulation:frame.score}),'added','result ledger');
    }
    const programme={...projector.view({now,days:2}),mode:'synthetic_offline',snapshotAt:now};
    const links=Object.fromEntries(definitions.map(({slug},j)=>[packs[j].canonicalKey,
      {fixture:slug,frame:j===0?frame.id:future.id}]));
    snapshots[checkpoint]={programme,links};
  }
  return {mode:'synthetic_offline',timezone:'Europe/Istanbul',snapshots};
}
if(require.main===module)console.log(JSON.stringify(buildLinkedProgramme(),null,2));
module.exports={buildLinkedProgramme};
