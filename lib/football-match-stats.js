'use strict';

const periods=['match','firstHalf','secondHalf','extraTime'];
const fields={
 possessionPct:'percent',shots:'count',shotsOnTarget:'count',corners:'count',fouls:'count',
 offsides:'count',passes:'count',passesCompleted:'count',saves:'count',expectedGoals:'decimal'
};
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);

function side(value){
 if(value===null||value===undefined)return null;
 if(!object(value)||Object.keys(value).some(k=>!own(fields,k)))return undefined;
 const result={};
 for(const [field,type] of Object.entries(fields)){
  const n=own(value,field)?value[field]:null;
  if(n!==null&&(!Number.isFinite(n)||n<0||
    (type==='count'&&!Number.isSafeInteger(n))||(type==='percent'&&n>100)))return undefined;
  result[field]=n;
 }
 if(result.shots!==null&&result.shotsOnTarget!==null&&result.shotsOnTarget>result.shots)return undefined;
 if(result.passes!==null&&result.passesCompleted!==null&&result.passesCompleted>result.passes)return undefined;
 return result;
}

function normalizeFootballStats(row){
 const {startsAt,periods:input}=row;
 if(!Number.isSafeInteger(startsAt)||startsAt<0||startsAt>8640000000000000||!object(input)||
    Object.keys(input).some(k=>!periods.includes(k)))return null;
 const output={};
 for(const period of periods){
  if(!own(input,period)||input[period]===null){output[period]=null;continue;}
  const segment=input[period];
  if(!object(segment)||Object.keys(segment).some(k=>k!=='home'&&k!=='away'))return null;
  const home=side(own(segment,'home')?segment.home:null),away=side(own(segment,'away')?segment.away:null);
  if(home===undefined||away===undefined)return null;
  const hp=home?.possessionPct,ap=away?.possessionPct;
  // Accept independent rounding; do not reconstruct a missing value.
  if(hp!=null&&ap!=null&&Math.abs(hp+ap-100)>1)return null;
  output[period]=(home===null&&away===null)?null:{home,away};
 }
 return Object.values(output).some(Boolean)?{startsAt,periods:output}:null;
}
function statisticsRows(payload,period='match'){
 if(!periods.includes(period))throw new RangeError('Unsupported football statistics period');
 const segment=payload?.periods?.[period];
 if(!segment)return null;
 const passAccuracy=team=>team?.passes>0&&team.passesCompleted!==null?
  Math.round((team.passesCompleted/team.passes)*1000)/10:null;
 const rows=Object.entries(fields).map(([key,unit])=>({
  key,unit,home:segment.home?.[key]??null,away:segment.away?.[key]??null
 }));
 rows.push({key:'passAccuracyPct',unit:'percent',home:passAccuracy(segment.home),away:passAccuracy(segment.away)});
 return rows.filter(row=>row.home!==null||row.away!==null);
}
module.exports={normalizeFootballStats,statisticsRows};
