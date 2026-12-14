'use strict';

const periods=new Map([
 ['first_half',[0,45]],['second_half',[45,90]],['extra_first',[90,105]],['extra_second',[105,120]],['shootout',null]
]);
const kinds=new Set(['goal','yellow_card','red_card','substitution','var_review','shootout_kick']);
const id=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{1,96}$/.test(value);
const time=value=>Number.isSafeInteger(value)&&value>=0&&value<=8640000000000000;
const range=(value,min,max)=>Number.isSafeInteger(value)&&value>=min&&value<=max;
function person(value){
 if(!value||!id(value.id)||typeof value.name!=='string'||value.name.length>120||
    !value.name.trim()||/[\x00-\x1f\x7f]/.test(value.name))return null;
 return {id:value.id,name:value.name.trim()};
}

function normalizeFootballEvents(row){
 const {startsAt,coverage,events}=row;
 if(!time(startsAt)||!['partial','complete'].includes(coverage)||!Array.isArray(events)||events.length>250)return null;
 const all=[],ids=new Set(),orders=new Set();
 for(const item of events){
  const {kind,period,minute=null,addedMinute=0,order,side=null,relatedEventId=null,decision=null}=item||{};
  if(!id(item?.id)||ids.has(item.id)||!range(order,0,1000000)||orders.has(order)||
     !periods.has(period)||!kinds.has(kind)||(side!==null&&!['home','away'].includes(side)))return null;
  if(kind!=='var_review'&&side===null)return null;
  if((kind==='shootout_kick')!==(period==='shootout'))return null;
  const bound=periods.get(period);
  if(bound===null?(minute!==null||addedMinute!==0):
     (!range(minute,...bound)||!range(addedMinute,0,30)||(addedMinute>0&&minute!==bound[1])))return null;
  const player=item.player==null?null:person(item.player);
  const replacement=item.replacement==null?null:person(item.replacement);
  if((item.player!=null&&!player)||(item.replacement!=null&&!replacement))return null;
  if(kind==='substitution'){
    if(!player||!replacement||player.id===replacement.id)return null;
  }else if(replacement!==null)return null;
  const allowed=kind==='goal'?['confirmed','under_review','overturned']:
    kind==='var_review'?['reviewing','upheld','overturned']:
    kind==='shootout_kick'?['scored','missed']:null;
  if(decision!==null&&!allowed?.includes(decision))return null;
  if(relatedEventId!==null&&(kind!=='var_review'||!id(relatedEventId)||relatedEventId===item.id))return null;
  ids.add(item.id);orders.add(order);
  all.push({id:item.id,kind,period,minute,addedMinute,order,side,player,replacement,relatedEventId,decision});
 }
 const rank=[...periods.keys()];
 all.sort((a,b)=>rank.indexOf(a.period)-rank.indexOf(b.period)||a.minute-b.minute||a.addedMinute-b.addedMinute||a.order-b.order);
 return {startsAt,coverage,events:all};
}

function compareTimelines(previous,current){
 if(!previous||!current||previous.startsAt!==current.startsAt)return {added:[],changed:[],removed:[]};
 const prior=new Map(previous.events.map(event=>[event.id,event]));
 const next=new Map(current.events.map(event=>[event.id,event]));
 return {
  added:current.events.filter(event=>!prior.has(event.id)).map(event=>event.id),
  changed:current.events.filter(event=>prior.has(event.id)&&JSON.stringify(prior.get(event.id))!==JSON.stringify(event)).map(event=>event.id),
  // A missing event in partial coverage is not evidence of removal.
  removed:current.coverage==='complete'?previous.events.filter(event=>!next.has(event.id)).map(event=>event.id):[]
 };
}

module.exports={normalizeFootballEvents,compareTimelines};
