'use strict';

// Does not represent HTTP request counts or on-field event latency.
function createFeedHealth(){
  const lanes=new Map();
  function record(key,status,frame){
    let lane=lanes.get(key);
    if(!lane){
      if(status!=='added'&&status!=='updated')return;
      lane={counts:{},lastAttemptReceivedAt:null,observations:0,changes:0,last:null,previous:null,lastChangedAt:null};
      lanes.set(key,lane);
    }
    lane.counts[status]=(lane.counts[status]??0)+1;
    lane.lastAttemptReceivedAt=frame.receivedAt;
    if(status==='added'||status==='updated'){
      const prior=lane.last;
      if(prior&&prior.signature!==frame.signature){lane.changes++;lane.lastChangedAt=frame.observedAt;}
      lane.observations++;
      lane.previous=prior;
      lane.last={observedAt:frame.observedAt,receivedAt:frame.receivedAt,signature:frame.signature};
    }
  }
  function view(key,at,state){
    const lane=lanes.get(key);
    if(!lane)return {state,observations:0,changes:0,decisions:{},
      lastAttemptReceivedAt:null,lastAcceptedObservedAt:null,lastAcceptedReceivedAt:null,
      lastPayloadChangeObservedAt:null,observationAgeMs:null,observationToReceiptMs:null,
      acceptedObservationGapMs:null,acceptedReceiptGapMs:null};
    const {last,previous}=lane;
    return {
      state,observations:lane.observations,changes:lane.changes,decisions:{...lane.counts},
      lastAttemptReceivedAt:lane.lastAttemptReceivedAt,lastAcceptedObservedAt:last.observedAt,
      lastAcceptedReceivedAt:last.receivedAt,lastPayloadChangeObservedAt:lane.lastChangedAt,
      observationAgeMs:at-last.observedAt,observationToReceiptMs:last.receivedAt-last.observedAt,
      acceptedObservationGapMs:previous===null?null:last.observedAt-previous.observedAt,
      acceptedReceiptGapMs:previous===null?null:last.receivedAt-previous.receivedAt
    };
  }
  return Object.freeze({record,view});
}
module.exports={createFeedHealth};
