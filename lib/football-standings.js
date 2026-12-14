'use strict';
const {eventKey}=require('./sports-fixture-index.js');

const count=n=>Number.isSafeInteger(n)&&n>=0&&n<=10000;
function identity({source,competitionId,seasonId,stageId}={}){
  const competition=eventKey(source,competitionId);
  const season=eventKey(source,seasonId);
  const stage=eventKey(source,stageId);
  return competition&&season&&stage?JSON.stringify([competition,season,stage]):null;
}

function normalize(row,source){
  const teamKey=eventKey(source,row?.teamId);
  const name=row?.name;
  if(!teamKey||typeof name!=='string'||!name.trim()||name.length>120||/[\x00-\x1f\x7f]/.test(name))return null;
  const {rank,played,wins,draws,losses,goalsFor,goalsAgainst,points}=row;
  if(!count(rank)||rank<1||![played,wins,draws,losses,goalsFor,goalsAgainst].every(count)||
      played!==wins+draws+losses||!Number.isSafeInteger(points)||Math.abs(points)>30000)return null;
  return Object.freeze({teamKey,name:name.trim(),rank,played,wins,draws,losses,goalsFor,goalsAgainst,points});
}

function createFootballStandings(){
  const snapshots=new Map();
  function ingest(frame){
    if(!frame||typeof frame!=='object')return 'invalid';
    const key=identity(frame);
    const {source,revision,observedAt,coverage,rows}=frame;
    if(!key||!Number.isSafeInteger(revision)||revision<0||!Number.isSafeInteger(observedAt)||observedAt<0||
       !['complete','partial','withdrawn'].includes(coverage)||!Array.isArray(rows)||rows.length>250||
       (coverage==='withdrawn'?rows.length!==0:rows.length===0))return 'invalid';
    const normalized=[];
    for(const row of rows){
      const n=normalize(row,source);
      if(!n)return 'invalid';
      normalized.push(n);
    }
    normalized.sort((a,b)=>a.rank-b.rank);
    if(new Set(normalized.map(r=>r.teamKey)).size!==normalized.length||
       new Set(normalized.map(r=>r.rank)).size!==normalized.length||
       (coverage==='complete'&&normalized.some((r,i)=>r.rank!==i+1)))return 'invalid';
    const snapshot=Object.freeze({revision,observedAt,coverage,rows:Object.freeze(normalized)});
    const prior=snapshots.get(key);
    if(prior){
      if(revision<prior.snapshot.revision)return 'stale';
      if(revision===prior.snapshot.revision){
        if(JSON.stringify(snapshot)===JSON.stringify(prior.snapshot))return 'duplicate';
        prior.conflict=true;
        return 'conflict';
      }
      if(observedAt<prior.snapshot.observedAt)return 'stale';
    }
    snapshots.set(key,{snapshot,conflict:false});
    return prior?'updated':'added';
  }
  function view(scope,{now,maxAgeMs}={}){
    const key=scope&&identity(scope);
    if(!key||!Number.isSafeInteger(now)||now<0||!Number.isSafeInteger(maxAgeMs)||maxAgeMs<0)return null;
    const record=snapshots.get(key);
    const {snapshot,conflict}=record??{};
    const state=!snapshot||snapshot.observedAt>now?'missing':conflict?'conflict':
      snapshot.coverage==='withdrawn'?'withdrawn':now-snapshot.observedAt>maxAgeMs?'stale':snapshot.coverage;
    const visible=state==='complete'||state==='partial';
    return Object.freeze({state,revision:visible?snapshot.revision:null,observedAt:visible?snapshot.observedAt:null,
      rows:visible?snapshot.rows:Object.freeze([])});
  }
  return Object.freeze({ingest,view});
}

module.exports={createFootballStandings};
