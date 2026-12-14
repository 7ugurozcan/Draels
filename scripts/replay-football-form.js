'use strict';
const {createFixtureIndex}=require('../lib/sports-fixture-index.js');
const {createFixtureDirectory}=require('../lib/sports-fixture-directory.js');
const {createFootballResultLedger}=require('../lib/football-result-summary.js');
const {createFootballForm}=require('../lib/football-match-form.js');

function demoFootballForm(){
 const index=createFixtureIndex(),directory=createFixtureDirectory(),results=createFootballResultLedger();
 const kick=Date.parse('2026-12-14T18:00:00+03:00'), day=86400000;
 const home={id:'demo-home',name:'Arsenal'},away={id:'demo-away',name:'Chelsea'};
 const river={id:'demo-river',name:'River Town'},port={id:'demo-port',name:'Port City'};
 const competition={id:'demo-league',name:'Demo League'};
 for(const [eventId,offset,h,a,regulation] of [
  ['today',0,home,away,null],['h2h-1',-21,away,home,[1,1]],['h2h-2',-45,home,away,[1,0]],
  ['form-1',-3,home,river,[3,0]],['form-2',-4,port,away,[0,1]],['pending',-1,home,away,null]
 ]){
  const base={source:'demo',eventId,revision:1};
  const startsAt=kick+offset*day;
  index.ingest({...base,phase:offset===0?'scheduled':'finished',startsAt});
  directory.ingest({...base,sport:'football',competition,home:h,away:a});
  if(regulation)results.ingest({...base,phase:'finished',status:'official',observedAt:startsAt+7200000,regulation});
 }
 return {mode:'synthetic_offline',matchKey:'Football|Arsenal|Chelsea',
  form:createFootballForm({index,directory,results}).view('demo:today',{now:kick-1000})};
}

if(require.main===module)console.log(JSON.stringify(demoFootballForm(),null,2));
module.exports={demoFootballForm};
