'use strict';
const {eventKey}=require('./sports-fixture-index.js');
const validTime=n=>Number.isSafeInteger(n)&&n>=0&&n<=8640000000000000;
const matchKey=value=>{
 if(typeof value!=='string')return false;
 const [source,id,...rest]=value.split(':');
 return rest.length===0&&eventKey(source,id)===value;
};
const missingPair=(p)=>!Array.isArray(p)||p.length!==2||p.some(n=>!Number.isSafeInteger(n)||n<0);
const countForms=rows=>({
 wins:rows.filter(r=>r.outcome==='win').length,
 draws:rows.filter(r=>r.outcome==='draw').length,
 losses:rows.filter(r=>r.outcome==='loss').length
});

function createFootballForm({index,directory,results}){
 if(typeof index?.get!=='function'||typeof index?.list!=='function'||typeof directory?.get!=='function'||
    typeof results?.attributedSummary!=='function')throw new TypeError('Fixture index, directory and result ledger required');

 function view(key,{now,limit=5,sameCompetition=false}={}){
  if(!matchKey(key)||!validTime(now)||!Number.isInteger(limit)||limit<1||limit>20||
     typeof sameCompetition!=='boolean')throw new RangeError('Invalid form query');
  const focus=index.get(key),teams=directory.get(key);
  if(!focus||teams?.sport!=='football')return null;
  const cutoff=Math.min(now,focus.startsAt);
  const home=teams.home.key,away=teams.away.key,selected={home:[],away:[],h2h:[]};
  const pending={home:0,away:0,h2h:0};
  const previous=index.list({phase:'finished',until:cutoff}).slice().reverse();
  for(const f of previous){
   // The caller must supply revisions from a single authorized identity registry.
   // Never join by club name or combine providers based on a matching display name.
   if(f.key===key||f.source!==focus.source)continue;
   const directoryEntry=directory.get(f.key);
   if(directoryEntry?.sport!=='football'||(sameCompetition&&directoryEntry.competition.key!==teams.competition.key))continue;
   const priorHome=directoryEntry.home.key,priorAway=directoryEntry.away.key;
   const includesHome=priorHome===home||priorAway===home;
   const includesAway=priorHome===away||priorAway===away;
   if(!includesHome&&!includesAway)continue;
   const {summary,observedAt}=results.attributedSummary(f.key);
   if(!['official','corrected'].includes(summary.state)||missingPair(summary.regulationScore)||
      !validTime(observedAt)||observedAt>cutoff||observedAt<f.startsAt){
    if(includesHome)pending.home++;
    if(includesAway)pending.away++;
    if(includesHome&&includesAway)pending.h2h++;
    continue;
   }
   const form=(team)=>{
    const atHome=priorHome===team;
    const [scored,conceded]=atHome?summary.regulationScore:[...summary.regulationScore].reverse();
    return {key:f.key,startsAt:f.startsAt,venue:atHome?'home':'away',
     opponent:atHome?directoryEntry.away:directoryEntry.home,
     score:[scored,conceded],outcome:scored===conceded?'draw':scored>conceded?'win':'loss',
     resultRevision:summary.revision};
   };
   if(includesHome&&selected.home.length<limit)selected.home.push(form(home));
   if(includesAway&&selected.away.length<limit)selected.away.push(form(away));
   if(includesHome&&includesAway&&selected.h2h.length<limit)selected.h2h.push(form(home));
  }
  return {key,cutoff,limit,sameCompetition,
   home:{team:teams.home,rows:selected.home,...countForms(selected.home),unconfirmed:pending.home},
   away:{team:teams.away,rows:selected.away,...countForms(selected.away),unconfirmed:pending.away},
   headToHead:{perspective:'current_home_team',rows:selected.h2h,...countForms(selected.h2h),unconfirmed:pending.h2h}};
 }
 return Object.freeze({view});
}
module.exports={createFootballForm};
