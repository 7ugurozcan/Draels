'use strict';

const { eventKey } = require('./sports-fixture-index.js');
const maxTimestamp=8640000000000000;
const timestamp=value=>Number.isSafeInteger(value)&&value>=0&&value<=maxTimestamp;
const goals=value=>Number.isSafeInteger(value)&&value>=0&&value<=999;
const scorePair=value=>Array.isArray(value)&&value.length===2&&goals(value[0])&&goals(value[1]);
const phases=new Set(['live','finished','postponed','cancelled','abandoned']);
const statuses=new Set(['provisional','official','corrected','withdrawn']);
const has=(object,key)=>Object.prototype.hasOwnProperty.call(object,key);

function normalize(input){
  const key=eventKey(input?.source,input?.eventId);
  if(!key||!Number.isSafeInteger(input.revision)||input.revision<0||!timestamp(input.observedAt)||
     !phases.has(input.phase)||!statuses.has(input.status))return null;
  const {phase,status}=input;
  if(['official','corrected'].includes(status)&&phase!=='finished')return null;
  const scores={};
  for(const field of ['halfTime','regulation','extraTimeTotal','shootout']){
    const value=has(input,field)?input[field]:null;
    if(value!==null&&!scorePair(value))return null;
    scores[field]=value===null?null:Object.freeze([...value]);
  }
  if((phase!=='finished'||status==='withdrawn')&&[scores.regulation,scores.extraTimeTotal,scores.shootout].some(Boolean))return null;
  if(scores.regulation&&scores.halfTime&&scores.halfTime.some((n,i)=>n>scores.regulation[i]))return null;
  if(scores.extraTimeTotal&&scores.regulation&&scores.regulation.some((n,i)=>n>scores.extraTimeTotal[i]))return null;
  return Object.freeze({ key,phase,status,revision:input.revision,observedAt:input.observedAt,...scores });
}

function regulationSummary(row){
  const empty={regulationScore:null,outcome:null,totalGoals:null,overTwoAndHalf:null,bothTeamsScored:null};
  if(!row)return {state:'missing',...empty};
  if(row.status==='withdrawn')return {state:'withdrawn',...empty};
  if(['postponed','cancelled','abandoned'].includes(row.phase))return {state:'unavailable',...empty};
  if(row.phase!=='finished'||row.status==='provisional')return {state:'pending',...empty};
  if(!row.regulation)return {state:'missing_regulation',...empty};
  const [home,away]=row.regulation;
  return {
    state:row.status==='corrected'?'corrected':'official', regulationScore:[home,away],
    outcome:home===away?'draw':home>away?'home':'away',
    totalGoals:home+away, overTwoAndHalf:home+away>2.5, bothTeamsScored:home>0&&away>0
  };
}

function createFootballResultLedger(){
  const entries=new Map();
  function ingest(input){
    const row=normalize(input);
    if(!row)return 'invalid';
    const prior=entries.get(row.key);
    if(prior&&prior.row.revision>row.revision)return 'stale';
    const {observedAt, ...data}=row;
    const signature=JSON.stringify(data);
    if(prior&&prior.row.revision===row.revision){
      if(prior.signature===signature)return 'duplicate';
      // Same-revision disagreements cannot be resolved by arrival order.
      prior.conflicted=true;
      return 'conflict';
    }
    if(prior&&row.observedAt<prior.row.observedAt)return 'regressed_time';
    if(prior&&['official','corrected'].includes(prior.row.status)&&!['corrected','withdrawn'].includes(row.status)){
      // A later official observation may fill a previously missing segment, but
      // may not silently change an already-published value.
      const fillOnly=row.status==='official'&&['halfTime','regulation','extraTimeTotal','shootout'].every(k=>
        prior.row[k]===null||JSON.stringify(row[k])===JSON.stringify(prior.row[k]));
      if(!fillOnly)return 'explicit_correction_required';
    }
    entries.set(row.key,{row,signature,conflicted:false});
    return prior?'updated':'added';
  }

  function summary(key){
    const entry=entries.get(key);
    if(entry?.conflicted)return {state:'conflict',revision:entry.row.revision,regulationScore:null,outcome:null,totalGoals:null,overTwoAndHalf:null,bothTeamsScored:null};
    return {...regulationSummary(entry?.row),revision:entry?.row.revision??null};
  }

  function attributedSummary(key){
    const entry=entries.get(key);
    return {summary:summary(key),observedAt:entry?.row.observedAt??null};
  }

  return Object.freeze({ingest,summary,attributedSummary});
}

module.exports={createFootballResultLedger};
