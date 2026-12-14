'use strict';
const { test }=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const data=require('../sports-programme-demo.json');
const {demoProgramme}=require('../scripts/replay-programme.js');

test('preview JSON is generated from the programme contract, not manually edited',()=>assert.deepEqual(data,demoProgramme()));
test('demo routes select the right current card shells and distinguish missing and zero scores',async()=>{
  const {mapProgramme}=await import('../programme-preview.mjs');
  for(const [view,key,state] of [['today','demo:1','Scheduled'],['tomorrow','demo:2','Scheduled'],
    ['future','demo:6','Scheduled'],['live','demo:3','Simulated live'],['results','demo:4','Final score'],['notices','demo:5','Postponed']]){
    const projection=mapProgramme(data,view);
    assert.deepEqual([...projection.visible],view==='results'?['demo:4','demo:7','demo:8','demo:9']:[key]);
    const card=projection.matches.find(m=>m[7].key===key);
    assert.match(card[4],new RegExp(state));
    assert.notEqual(card[4],card[7].league);
    if(view==='today'||view==='tomorrow'||view==='future'||view==='notices')assert.equal(card[3],'–');
  }
  const zero=structuredClone(data);
  zero.results[0].score=[0,0];
  zero.results[0].result.regulationScore=[0,0];
  assert.equal(mapProgramme(zero,'results').matches.find(m=>m[7].key==='demo:4')[3],'0 : 0');
});
test('empty, unsafe-shaped, wrong group and duplicate identities fail closed',async()=>{
  const {mapProgramme}=await import('../programme-preview.mjs');
  assert.throws(()=>mapProgramme({ ...data,mode:'live' },'today'));
  const duplicate=structuredClone(data);
  duplicate.programme[1].cards[0].key=duplicate.programme[0].cards[0].key;
  assert.throws(()=>mapProgramme(duplicate,'tomorrow'),/Invalid programme card/);
  const wrong=structuredClone(data);
  wrong.programme[0].cards[0].state='live';
  assert.throws(()=>mapProgramme(wrong,'today'),/Invalid programme card/);
  const empty=structuredClone(data);
  empty.programme[0].cards=[];
  assert.equal(mapProgramme(empty,'today').visible.size,0);
});
test('ordinary document and the fixture use same-origin script and explicit demo gates',()=>{
  const app=fs.readFileSync(path.resolve(__dirname,'../app.js'),'utf8');
  assert.match(app,/import\('\.\/programme-preview\.mjs'\)/);
  assert.match(app,/fetch\('\.\/sports-programme-demo\.json'\)/);
  assert.match(app,/has\('programme'\)/);
});

test('the result pane renders corrected regulation only and withholds provisional or withdrawn scores',async()=>{
  const {mapProgramme}=await import('../programme-preview.mjs');
  const {matches}=mapProgramme(data,'results');
  const find=id=>matches.find(m=>m[7].key==='demo:'+id);
  assert.equal(find('7')[3],'1 : 1');
  assert.match(find('7')[4],/Corrected score/);
  assert.equal(find('7')[7].detail,'90-minute total goals: 2');
  assert.equal(find('8')[3],'–');
  assert.match(find('8')[4],/awaiting confirmation/);
  assert.equal(find('9')[3],'–');
  assert.match(find('9')[4],/withdrawn/);
  const mismatch=structuredClone(data);
  mismatch.results[0].score=[3,2];
  assert.throws(()=>mapProgramme(mismatch,'results'),/Invalid final score/);
});
