'use strict';
const {createFixtureIndex}=require('../lib/sports-fixture-index.js');
const {createFixtureDirectory}=require('../lib/sports-fixture-directory.js');
const {createFootballResultLedger}=require('../lib/football-result-summary.js');
const {createFootballForm}=require('../lib/football-match-form.js');
const {createFootballStandings}=require('../lib/football-standings.js');
const {runPrematchDemo}=require('./replay-football-prematch.js');

function demoPrematchHistory(){
  const {canonicalKey,matchKey,startsAt}=runPrematchDemo();
  const identifiers={mode:'synthetic_offline',matchKey,canonicalKey};
  const source='demo',competition={id:'demo-iberian-league',name:'Demo Iberian League'};
  const scope={source,competitionId:competition.id,seasonId:'2026-27',stageId:'regular'};
  const team=(id,name)=>({id,name});
  const barcelona=team('barcelona','Barcelona'),madrid=team('madrid','Madrid');
  const coast=team('coast','Coast City'),valley=team('valley','Valley Town');
  const fixtures=[['prematch-clasico',0,barcelona,madrid,null],
    ['iberian-1',-14,barcelona,madrid,[2,1]],['iberian-2',-14,coast,valley,[0,0]],
    ['iberian-3',-7,barcelona,coast,[1,1]],['iberian-4',-7,madrid,valley,[3,0]]];
  const index=createFixtureIndex(), directory=createFixtureDirectory(),results=createFootballResultLedger();
  const verify=(result,where)=>{if(result!=='added')throw new Error(where+': '+result);};
  for(const [eventId,days,home,away,regulation] of fixtures){
    const kick=startsAt+days*86400000;
    const base={source,eventId,revision:1};
    verify(index.ingest({...base,phase:regulation?'finished':'scheduled',startsAt:kick}),'fixture');
    verify(directory.ingest({...base,sport:'football',competition,home,away}),'directory');
    if(regulation)verify(results.ingest({...base,phase:'finished',status:'official',observedAt:kick+7200000,regulation}),'result');
  }
  const ordered=[barcelona,madrid,coast,valley];
  const rows=ordered.map((t,i)=>{
    let played=0,wins=0,draws=0,losses=0,goalsFor=0,goalsAgainst=0;
    for(const [, ,home,away,regulation] of fixtures){
      if(!regulation||t!==home&&t!==away)continue;
      const [gf,ga]=t===home?regulation:[regulation[1],regulation[0]];
      played++;goalsFor+=gf;goalsAgainst+=ga;
      if(gf>ga)wins++;else if(gf===ga)draws++;else losses++;
    }
    return {teamId:t.id,name:t.name,rank:i+1,played,wins,draws,losses,goalsFor,goalsAgainst,points:wins*3+draws};
  });
  const standings=createFootballStandings(),observedAt=startsAt-7200000,maxAgeMs=86400000;
  verify(standings.ingest({...scope,revision:1,observedAt,coverage:'complete',rows}),'table');
  return {form:{...identifiers,form:createFootballForm({index,directory,results}).view(canonicalKey,{now:startsAt-3600000})},
    standings:{...identifiers,scope,sides:[barcelona,madrid].map(t=>({key:source+':'+t.id,name:t.name})),
      current:standings.view(scope,{now:startsAt-3600000,maxAgeMs}),
      expired:standings.view(scope,{now:observedAt+maxAgeMs+1,maxAgeMs})}};
}
if(require.main===module)console.log(JSON.stringify(demoPrematchHistory(),null,2));
module.exports={demoPrematchHistory};
