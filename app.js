const momentumSeries=(m,i)=>m[7]?[]:window.DRAELS_DEMO.momentum[m.slice(0,3).join('|')][i];const momentum=(m,i)=>momentumSeries(m,i).map((y,j,a)=>(j?'L':'M')+(300*j/(a.length-1))+' '+y).join('');const momentumEnd=(m,i)=>momentumSeries(m,i).at(-1)??45;
const programmeQuery=new URLSearchParams(location.search);
const programmeMode=programmeQuery.has('programme');
const splitMatchMode=!programmeMode&&programmeQuery.get('sportsMatch')==='1'&&programmeQuery.get('flow')==='unified';
const scheduledDemoKey='Football|Barcelona|Madrid';
let programmeSelection=null;
const watchlistStorage=programmeMode?'draels-programme-watchlist':'draels-watchlist';
const htmlText=value=>String(value).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const matches=programmeMode?[]:splitMatchMode?window.DRAELS_DEMO.matches.map(m=>m.slice(0,3).join('|')===scheduledDemoKey?
  [...m.slice(0,3),'–','Scheduled demo',m[5],m[6],{key:scheduledDemoKey}]:m):window.DRAELS_DEMO.matches;let saved=new Set();try{const stored=JSON.parse(localStorage.getItem(watchlistStorage)||'[]');if(Array.isArray(stored))saved=new Set(stored.filter(x=>typeof x==='string'))}catch{};const key=m=>m[7]?.key??m.slice(0,3).join('|');function renderSaved(){document.querySelector('#saved').innerHTML=matches.filter(m=>saved.has(key(m))).map(m=>`<div class="saved-row"><div><strong>${htmlText(m[1])} · ${htmlText(m[2])}</strong><small>${htmlText(m[0])} · Demo</small></div><button data-save="${matches.indexOf(m)}" aria-label="Remove ${htmlText(m[1])} versus ${htmlText(m[2])} from watchlist">Remove</button></div>`).join('')||'<p class="empty">Save a match to start your watchlist.</p>';}function renderMatches(list){document.querySelector('#cards').innerHTML=list.map(m=>`<article class="match"><small>${htmlText(m[0])} · Demo · ${htmlText(m[4])}</small><div class="teams"><div class="team"><span class="mark" style="color:${m[5]}">${htmlText(m[1].slice(0,2).toUpperCase())}</span>${htmlText(m[1])}</div><div class="score">${htmlText(m[3])}</div><div class="team"><span class="mark" style="color:${m[6]}">${htmlText(m[2].slice(0,2).toUpperCase())}</span>${htmlText(m[2])}</div></div><svg class="chart" viewBox="0 0 300 90" role="img" aria-label="${m[7]?'Momentum not available':'Illustrative momentum chart'}"><path d="M0 45H300 M0 75H300 M0 15H300" stroke="#333" fill="none"/><path d="${momentum(m,0)}" stroke="${m[5]}" stroke-width="3" fill="none"/><path d="${momentum(m,1)}" stroke="${m[6]}" stroke-width="3" fill="none"/><circle visibility="${m[7]?'hidden':'visible'}" cx="300" cy="${momentumEnd(m,0)}" r="4" fill="${m[5]}"/><circle visibility="${m[7]?'hidden':'visible'}" cx="300" cy="${momentumEnd(m,1)}" r="4" fill="${m[6]}"/></svg><p class="chart-label">${m[7]?'Momentum unavailable · demo snapshot':'Illustrative momentum · not live data'}</p><div class="match-bottom"><button class="match-open" data-match="${matches.indexOf(m)}">Match details</button><button class="save" data-save="${matches.indexOf(m)}" aria-pressed="${saved.has(key(m))}" aria-label="Save ${htmlText(m[1])} versus ${htmlText(m[2])}">${saved.has(key(m))?"★":"☆"}</button></div></article>`).join('')||'<p class="empty">No demo matches found.</p>';document.querySelector('#results').textContent=(programmeSelection?programmeSelection.label+' · ':'')+list.length+(list.length===1?' demo match':' demo matches');}renderMatches(matches);renderSaved();document.querySelector('#categories').innerHTML=window.DRAELS_DEMO.categories.map(x=>`<button class="category" aria-pressed="false" data-sport="${x[1]}"><b aria-hidden="true">${x[0]}</b>${x[1]}</button>`).join('');document.querySelector('#feed').innerHTML=window.DRAELS_DEMO.profiles.map(x=>`<article class="post"><div class="avatar" aria-hidden="true"><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="24" fill="#b84636"/><path d="M8 48V30Q8 14 22 15L17 5 30 13 40 8 37 24 44 30 32 36 30 48Z" fill="#171313"/><path d="M24 23l8-3-2 7z" fill="#fff"/><circle cx="29" cy="23" r="2" fill="#171313"/></svg></div><div><strong>${x[0]} · Demo profile</strong><p>${x[1]}</p></div></article>`).join('');document.querySelector('#wallet').onclick=()=>document.querySelector('#modal').showModal();document.querySelector('#close').onclick=()=>document.querySelector('#modal').close();
for(const dialog of document.querySelectorAll('dialog')){let opener=null;dialog.addEventListener('close',()=>{if(opener?.isConnected)opener.focus();opener=null;});const show=dialog.showModal.bind(dialog);dialog.showModal=()=>{opener=document.activeElement;show();};}document.querySelectorAll('nav button').forEach((b,i)=>b.onclick=()=>{document.querySelectorAll('nav button').forEach(x=>x.classList.remove('active'));b.classList.add('active');document.querySelectorAll('nav button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));document.querySelector(['.intro','#sports','#matches','#community','#watchlist'][i]).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'})});
const search=document.querySelector('#search');let sport='';function filter(){const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ı/g,'i');const terms=normalize(search.value).trim().split(/\s+/).filter(Boolean);renderMatches(matches.filter(m=>(!programmeSelection||programmeSelection.visible.has(key(m)))&&(!sport||m[0]===sport)&&terms.every(term=>normalize([...m.slice(0,3),m[7]?.league??''].join(' ')).includes(term))));}search.addEventListener('input',filter);document.querySelectorAll('.category').forEach(b=>b.addEventListener('click',()=>{sport=sport===b.dataset.sport?'':b.dataset.sport;document.querySelectorAll('.category').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.sport===sport)));filter();document.querySelector('#matches').scrollIntoView({block:'start'});}));document.querySelector('#reset').onclick=()=>{sport='';search.value='';document.querySelectorAll('.category').forEach(x=>x.setAttribute('aria-pressed','false'));filter();};
document.querySelectorAll('nav button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===0)));document.addEventListener('click',e=>{const b=e.target.closest('[data-save]');if(!b)return;const m=matches[Number(b.dataset.save)];if(!m)return;const k=key(m);if(saved.has(k))saved.delete(k);else saved.add(k);try{localStorage.setItem(watchlistStorage,JSON.stringify([...saved]))}catch{};const wasCard=b.classList.contains('save');filter();renderSaved();const replacement=document.querySelector('.save[data-save="'+matches.indexOf(m)+'"]');if(wasCard&&replacement)replacement.focus();else document.querySelector('#watchlist h2').setAttribute('tabindex','-1'),document.querySelector('#watchlist h2').focus();});
const profileDialog=document.querySelector('#profile-dialog');
const profiles=window.DRAELS_DEMO.profiles;
document.querySelectorAll('#feed .post').forEach((post,i)=>{
 const button=document.createElement('button');
 button.className='profile-open';button.textContent='View profile';
 button.setAttribute('aria-label','View demo profile '+profiles[i][0]);
 button.addEventListener('click',()=>{
 document.querySelector('#profile-title').textContent=profiles[i][0];
 document.querySelector('#profile-handle').textContent='@'+profiles[i][0].toLowerCase()+' · Fictional demo account';
 document.querySelector('#profile-activity').textContent=profiles[i][1];
 profileDialog.showModal();
 });
 post.append(button);
});
document.querySelector('#profile-close').addEventListener('click',()=>profileDialog.close());

const matchDialog=document.querySelector('#match-dialog');
const replayMatchKey='Football|Arsenal|Chelsea';
const replayPhases=new Map([['scheduled','Scheduled'],['live','Live simulation'],['finished','Full time']]);
const replayOdds=new Map([['awaiting_context','Waiting for live odds'],['suspended','Odds suspended'],['stale','Feed interrupted; odds hidden'],['closed','Odds closed']]);
const replayLineups=new Map([['confirmed','Confirmed'],['projected','Projected'],['pending','Pending'],['stale_confirmed','Last confirmed']]);
const timelineKinds=new Map([
  ['goal','Goal'],['var_review','VAR review'],['yellow_card','Yellow card'],['red_card','Red card'],
  ['substitution','Substitution'],['shootout_kick','Shootout kick']
]);
const timelineDecisions=new Map([
  ['confirmed','confirmed'],['under_review','under review'],['overturned','overturned'],
  ['reviewing','in progress'],['upheld','upheld'],['scored','scored'],['missed','missed']
]);
const timelineDefaultText='Illustrative score and status, not a live feed.';
const timelineNote=document.querySelector('#match-dialog p.muted');
let replayRun=null;
let lineupContent=null;
function stopMatchReplay(){
  if(lineupContent){lineupContent.remove();lineupContent=null;}
  if(replayRun){clearTimeout(replayRun.timer);replayRun=null;}
}
function validReplayFrame(frame){
  if(!replayPhases.has(frame?.phase)||!Array.isArray(frame.score)||frame.score.length!==2||
    !frame.score.every(value=>value===null||(Number.isSafeInteger(value)&&value>=0))||
    !replayLineups.has(frame.lineup?.home)||!replayLineups.has(frame.lineup?.away))return false;
  if(frame.phase==='scheduled'?!frame.score.every(value=>value===null):frame.score.some(value=>value===null))return false;
  if(frame.phase==='finished'&&frame.oddsState!=='closed')return false;
  return frame.oddsState==='fresh'
    ? Number.isFinite(frame.homeWin)&&frame.homeWin>1
    : replayOdds.has(frame.oddsState)&&frame.homeWin===null;
}
function timelineFrameValid(frame){
  if(!Array.isArray(frame?.score)||frame.score.length!==2||
    !frame.score.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=999))return false;
  if(frame.state!=='fresh')return ['missing','stale','conflict','awaiting_context','unavailable'].includes(frame.state)&&frame.events===null;
  return Array.isArray(frame.events)&&frame.events.length<=250&&frame.events.every(event=>{
    const validName=player=>player===null||(typeof player?.name==='string'&&player.name.length<=120&&player.name.trim());
    return timelineKinds.has(event?.kind)&&(event.minute===null||Number.isInteger(event.minute)&&event.minute>=0&&event.minute<=120)&&
      Number.isInteger(event.addedMinute)&&event.addedMinute>=0&&event.addedMinute<=30&&
      (event.decision===null||timelineDecisions.has(event.decision))&&validName(event.player)&&validName(event.replacement)&&
      (event.kind!=='substitution'||(event.player&&event.replacement));
  });
}
function timelineLine(event){
  const time=event.minute===null?'':event.minute+(event.addedMinute?'+'+event.addedMinute:'')+'′ ';
  const decision=event.decision?' '+timelineDecisions.get(event.decision):'';
  const people=event.kind==='substitution'?' ('+event.player.name+' → '+event.replacement.name+')':
    event.player?' ('+event.player.name+')':'';
  return time+timelineKinds.get(event.kind)+decision+people;
}

const statHeadlines=new Map([
  ['possessionPct',['Possession','percent']],['shots',['Shots','count']],
  ['shotsOnTarget',['On target','count']],['passAccuracyPct',['Pass accuracy','percent']]
]);
function statsFrameValid(frame){
  if(!['unavailable','missing','fresh','stale','conflict','awaiting_context'].includes(frame?.state)||
    !Array.isArray(frame.score)||frame.score.length!==2||
    !(frame.score.every(n=>n===null)||frame.score.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=999)))return false;
  return ['match','firstHalf'].every(period=>{
    const rows=frame[period];
    if(rows===null)return true;
    if(frame.state!=='fresh'||!Array.isArray(rows)||rows.length>12)return false;
    const names=new Set();
    return rows.every(row=>{
      if(typeof row?.key!=='string'||names.has(row.key)||!['count','decimal','percent'].includes(row.unit)||
         (statHeadlines.has(row.key)&&statHeadlines.get(row.key)[1]!==row.unit))return false;
      names.add(row.key);
      return [row.home,row.away].every(n=>n===null||(Number.isFinite(n)&&n>=0&&
        (row.unit!=='count'||Number.isSafeInteger(n))&&(row.unit!=='percent'||n<=100)));
    });
  });
}
function headlineStats(rows){
  const value=(n,unit)=>n===null?'–':String(n)+(unit==='percent'?'%':'');
  return rows?.filter(row=>statHeadlines.has(row.key)).map(row=>
    statHeadlines.get(row.key)[0]+' '+value(row.home,row.unit)+' : '+value(row.away,row.unit)).join(' · ')||'';
}

function previewFormText(bundle,match){
  const form=bundle?.form;
  const scheduled=key(match)===scheduledDemoKey;
  const expected=scheduled?['demo:prematch-clasico','demo:barcelona','demo:madrid']:['demo:today','demo:demo-home','demo:demo-away'];
  if(bundle?.mode!=='synthetic_offline'||bundle.matchKey!==key(match)||
     (scheduled&&bundle.canonicalKey!==expected[0])||form?.key!==expected[0]||
     form?.home?.team?.key!==expected[1]||form?.away?.team?.key!==expected[2]||
     form?.home?.team?.name!==match[1]||form?.away?.team?.name!==match[2]||
     form?.headToHead?.perspective!=='current_home_team')throw new Error('Invalid form fixture');
  const summary=group=>{
    if(![group.wins,group.draws,group.losses,group.unconfirmed].every(n=>Number.isSafeInteger(n)&&n>=0)||
       !Array.isArray(group.rows)||group.rows.length>20||
       group.rows.length!==group.wins+group.draws+group.losses)throw new Error('Invalid form rows');
    const results=group.rows.length?group.wins+'W '+group.draws+'D '+group.losses+'L':'No confirmed results';
    return results+(group.unconfirmed?' ('+group.unconfirmed+' pending)':'');
  };
  return [match[1]+': '+summary(form.home),match[2]+': '+summary(form.away),
    'H2H ('+match[1]+' perspective): '+summary(form.headToHead)].join(' · ');
}
function previewStandingsText(bundle,match,expired){
  const {scope,sides}=bundle??{};
  const scheduled=key(match)===scheduledDemoKey;
  const [competition,league,home,away]=scheduled?
    ['demo-iberian-league','Demo Iberian League','demo:barcelona','demo:madrid']:
    ['demo-league','Demo League','demo:demo-arsenal','demo:demo-chelsea'];
  if(bundle?.mode!=='synthetic_offline'||bundle.matchKey!==key(match)||
     (scheduled&&bundle.canonicalKey!=='demo:prematch-clasico')||
     scope?.source!=='demo'||scope.competitionId!==competition||scope.seasonId!=='2026-27'||
     scope.stageId!=='regular'||!Array.isArray(sides)||sides.length!==2||
     sides[0]?.key!==home||sides[1]?.key!==away||
     sides[0]?.name!==match[1]||sides[1]?.name!==match[2])throw new Error('Invalid standings scope');
  const table=expired?bundle.expired:bundle.current;
  if(!Array.isArray(table?.rows)||table.rows.length>250)throw new Error('Invalid standings rows');
  if(table.state==='stale')return 'Standings out of date. Positions and points hidden.';
  if(table.state!=='complete'&&table.state!=='partial')return 'Standings not available.';
  const summary=sides.map(side=>{
    const rows=table.rows.filter(row=>row?.teamKey===side.key);
    if(!rows.length&&table.state==='partial')return side.name+': no position reported';
    const [row]=rows;
    if(rows.length!==1||row.name!==side.name||!Number.isSafeInteger(row.rank)||row.rank<1||
       !Number.isSafeInteger(row.played)||row.played<0||!Number.isSafeInteger(row.points))throw new Error('Invalid standings team');
    return side.name+' #'+row.rank+' ('+row.points+' pts, '+row.played+' played)';
  });
  return league+' · 2026/27 · '+(table.state==='partial'?'Partial table · ':'')+summary.join(' · ');
}
const matchPreviewSections=[
  ['overview','Özet'],['odds','Oranlar'],['lineup','Kadro'],['timeline','Olaylar'],
  ['stats','İstatistik'],['form','Form ve H2H'],['standings','Puan Durumu']
];
let matchPreviewNav=null;
function removeMatchPreviewNav(){
  if(!matchPreviewNav)return;
  matchPreviewNav.controls.remove();
  matchPreviewNav.flow?.controls.remove();
  for(const [node,display] of matchPreviewNav.momentum)node.style.display=display;
  matchPreviewNav=null;
}
function openMatchPreviewNav(match,entry=null){
  if(programmeQuery.get('sportsMatch')!=='1'||(key(match)!==replayMatchKey&&!(splitMatchMode&&key(match)===scheduledDemoKey)))return false;
  const controls=document.createElement('div');
  controls.className='tools';
  controls.setAttribute('role','group');
  controls.setAttribute('aria-label','Maç detayları demo bölümleri');
  controls.lang='tr';
  const chart=document.querySelector('#detail-chart');
  const momentum=[chart.previousElementSibling,chart,chart.nextElementSibling]
    .filter(Boolean).map(node=>[node,node.style.display]);
  for(const [node] of momentum)node.style.display='none';
  const buttons=new Map();
  const nav={controls,momentum};
  if(programmeQuery.get('flow')==='unified')nav.flow=createSharedMatchFlow(match,nav,entry?.stage);
  const select=section=>{
    if(!matchDialog.open||matchPreviewNav!==nav)return;
    stopMatchReplay();
    for(const [id,button] of buttons){
      button.setAttribute('aria-pressed',String(id===section));
      button.classList.toggle('active',id===section);
    }
    if(nav.flow){nav.flow.select(section);return;}
    if(section==='overview'){
      document.querySelector('#match-meta').textContent='Football · Match detail demo';
      document.querySelector('#match-score').textContent='–';
      timelineNote.textContent='Her bölüm ayrı bir örnek senaryo çalıştırır. Canlı veri bağlantısı yok.';
    }else{
      timelineNote.textContent='Örnek senaryo yükleniyor…';
      void startMatchReplay(match,section);
    }
  };
  for(const [id,label] of matchPreviewSections){
    const button=document.createElement('button');
    button.type='button';
    button.textContent=label;
    button.addEventListener('click',()=>select(id));
    buttons.set(id,button);controls.append(button);
  }
  timelineNote.before(controls);
  if(nav.flow)timelineNote.before(nav.flow.controls);
  matchPreviewNav=nav;
  select(entry?.section??'overview');
  return true;
}
const lineupLabels=new Map([['confirmed','Kesinleşti'],['projected','Tahmini'],
  ['pending','Henüz açıklanmadı'],['withdrawn','Geri çekildi']]);
function validLineupSide(side){
  if(!lineupLabels.has(side?.state))return false;
  if(!['confirmed','projected'].includes(side.state))return side.roster===null;
  const r=side.roster;
  if(r?.status!==side.state||typeof r.formation!=='string'||!/^[1-9](?:-[1-9]){1,4}$/.test(r.formation)||
    !Array.isArray(r.starters)||r.starters.length!==11||!Array.isArray(r.bench)||r.bench.length>25)return false;
  const all=[...r.starters,...r.bench];
  return new Set(all.map(p=>p?.id)).size===all.length&&all.every(p=>
    typeof p?.id==='string'&&typeof p.name==='string'&&!!p.name.trim()&&p.name.length<=120&&
    Number.isInteger(p.shirtNumber)&&p.shirtNumber>=1&&p.shirtNumber<=99&&['GK','DF','MF','FW'].includes(p.position));
}
function renderLineupFrame(frame,match){
  if(lineupContent)lineupContent.remove();
  const block=document.createElement('div');
  block.lang='tr';
  block.setAttribute('aria-label','Örnek oyuncu listeleri');
  const positions={GK:'Kaleci',DF:'Defans',MF:'Orta saha',FW:'Forvet'};
  for(const [side,name] of [[frame.home,match[1]],[frame.away,match[2]]]){
    const heading=document.createElement('h3');
    heading.textContent=name+' · '+lineupLabels.get(side.state)+(side.roster?' · '+side.roster.formation:'');
    block.append(heading);
    if(!side.roster)continue;
    for(const [label,players] of [['İlk 11',side.roster.starters],['Yedekler',side.roster.bench]]){
      const details=document.createElement('details');
      details.dataset.lineupGroup=name+'|'+label;
      details.open=lineupContent?.querySelectorAll?Array.from(lineupContent.querySelectorAll('details')).some(old=>old.dataset.lineupGroup===details.dataset.lineupGroup&&old.open):false;
      const title=document.createElement('summary');
      title.textContent=label+' ('+players.length+')';
      const list=document.createElement('ul');
      for(const player of players){
        const li=document.createElement('li');
        li.textContent=player.shirtNumber+' · '+player.name+' · '+positions[player.position];
        list.append(li);
      }
      details.append(title,list);
      block.append(details);
    }
  }
  timelineNote.after(block);
  lineupContent=block;
}
const sharedStageLabels=new Map([
  ['pre_match','Maç öncesi'],['kickoff','Başlama vuruşu'],['live','Canlı örnek'],
  ['goal_under_review','Gol incelemede'],['var_overturn','VAR: Gol iptal'],
  ['market_reopened','Örnek oranlar açıldı'],['feed_interrupted','Veri akışı kesildi'],
  ['feed_recovered','Veri akışı geri geldi'],['final','Maç bitti']
]);
const scheduledStageLabels=new Map([['pre_match','Maç öncesi'],['lineup_announced','İlk 11 açıklandı']]);
function validSharedFlow(bundle,match,scheduled){
  const stageLabels=scheduled?scheduledStageLabels:sharedStageLabels;
  const expected=scheduled?'demo:prematch-clasico':'demo:unified-football';
  if(bundle?.mode!=='synthetic_offline'||bundle.matchKey!==key(match)||bundle.canonicalKey!==expected||
    !Array.isArray(bundle.frames)||bundle.frames.length!==stageLabels.size)return false;
  if(scheduled&&(!Number.isSafeInteger(bundle.startsAt)||bundle.startsAt<0||bundle.startsAt>8640000000000000))return false;
  return bundle.frames.every((f,i)=>f?.id===[...stageLabels.keys()][i]&&
    (!scheduled||(f.phase==='scheduled'&&f.minute===null&&f.at<bundle.startsAt))&&
    Number.isSafeInteger(f.at)&&(!i||f.at>bundle.frames[i-1].at)&&replayPhases.has(f.phase)&&
    (f.minute===null||Number.isSafeInteger(f.minute)&&f.minute>=0)&&
    Array.isArray(f.score)&&f.score.length===2&&
    f.score.every(n=>f.phase==='scheduled'?n===null:Number.isSafeInteger(n)&&n>=0)&&
    ['fresh','stale'].includes(f.scoreState)&&
    (f.odds?.state==='fresh'?Number.isFinite(f.odds.homeWin)&&f.odds.homeWin>1:f.odds?.homeWin===null)&&
    validLineupSide(f.lineup?.home)&&validLineupSide(f.lineup?.away)&&
    (f.timeline?.events===null||Array.isArray(f.timeline?.events)&&f.timeline.events.every(e=>e&&timelineKinds.has(e.kind)))&&
    f.stats&&(f.stats.match===null||Array.isArray(f.stats.match)));
}
function createSharedMatchFlow(match,nav,startStage='pre_match'){
  const scheduled=key(match)===scheduledDemoKey;
  const stageLabels=scheduled?scheduledStageLabels:sharedStageLabels;
  let kickoffLabel=null;
  const controls=document.createElement('div');
  controls.className='tools';
  controls.lang='tr';
  const status=document.createElement('span');
  status.setAttribute('role','status');
  const button=label=>{
    const b=document.createElement('button');
    b.type='button';b.textContent=label;b.disabled=true;
    return b;
  };
  const back=button('Önceki aşama'),next=button('Sonraki aşama');
  controls.append(back,status,next);
  const meta=document.querySelector('#match-meta'),score=document.querySelector('#match-score');
  let frames=null,index=0,section='overview',loading=false,error=false;
  const history=new Map();
  let scheduledHistory=null;
  const active=()=>matchDialog.open&&matchPreviewNav===nav;
  function loadHistory(kind){
    if(history.has(kind))return;
    const state={};history.set(kind,state);
    const read=async url=>{
      const response=await fetch(url);
      if(!response.ok)throw new Error('Missing archive');
      return response.json();
    };
    const payload=scheduled?(scheduledHistory??=read('./sports-prematch-history-demo.json')).then(bundle=>bundle?.[kind]):
      read(kind==='form'?'./sports-form-demo.json':'./sports-standings-demo.json');
    payload.then(bundle=>{
      state.text=kind==='form'?previewFormText(bundle,match):previewStandingsText(bundle,match,programmeQuery.get('standingsState')==='expired');
    }).catch(()=>{state.text='Örnek geçmiş verisi yüklenemedi.';}).then(()=>{
      if(active()&&section===kind)render();
    });
  }
  function render(){
    if(!active())return;
    const f=frames?.[index];
    back.disabled=!f||index===0;
    next.disabled=!f||index===frames.length-1;
    status.textContent=f?(index+1)+' / '+frames.length:'';
    if(!f){
      score.textContent='–';
      meta.textContent='Futbol · Örnek maç akışı';
      timelineNote.textContent=error?'Örnek maç akışı yüklenemedi.':'Örnek maç akışı yükleniyor…';
      return;
    }
    score.textContent=f.score[0]===null?'–':f.score.join(' : ');
    meta.textContent=['Futbol','Örnek maç',stageLabels.get(f.id),kickoffLabel,
      f.minute===null?null:f.minute+'′',f.id==='feed_interrupted'?'Son alınan skor':null].filter(Boolean).join(' · ');
    switch(section){
      case 'odds':
        timelineNote.textContent=f.odds.state==='fresh'?'Örnek ev sahibi oranı: '+f.odds.homeWin.toFixed(2):
          f.odds.state==='suspended'?'Örnek oranlar askıda.':f.odds.state==='closed'?'Örnek oranlar kapandı.':'Güncel örnek oran yok.';
        break;
      case 'lineup':
        timelineNote.textContent='Oyuncu adları örnektir.';
        renderLineupFrame(f.lineup,match);
        break;
      case 'timeline':
        timelineNote.textContent=f.timeline.events?.length?f.timeline.events.map(timelineLine).join(' · '):
          f.timeline.state==='stale'?'Olay akışı eski; kayıtlar gizlendi.':'Gösterilecek örnek olay yok.';
        break;
      case 'stats':
        timelineNote.textContent=f.stats.state==='stale'?'İstatistikler eski; değerler gizlendi.':
          headlineStats(f.stats.match);
        if(!timelineNote.textContent)timelineNote.textContent='Örnek istatistik henüz yok.';
        break;
      case 'form':case 'standings':
        loadHistory(section);
        timelineNote.textContent=history.get(section)?.text??'Örnek geçmiş verisi yükleniyor…';
        break;
      default:
        timelineNote.textContent='Önceki / sonraki aşamayla örnek maçı ilerlet. Skor ve maç aşaması sekmeler arasında korunur.';
    }
  }
  function move(step){
    if(!active()||!frames)return;
    index=Math.max(0,Math.min(frames.length-1,index+step));render();
  }
  back.addEventListener('click',()=>move(-1));next.addEventListener('click',()=>move(1));
  function select(kind){
    section=kind;
    render();
    if(loading)return;
    loading=true;
    fetch(scheduled?'./sports-prematch-demo.json':'./sports-unified-demo.json').then(r=>{
      if(!r.ok)throw new Error('Missing flow');
      return r.json();
    }).then(bundle=>{
      if(!validSharedFlow(bundle,match,scheduled))throw new Error('Invalid flow');
      if(scheduled)kickoffLabel=new Intl.DateTimeFormat('tr-TR',{timeZone:'Europe/Istanbul',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(bundle.startsAt)+' TSİ';
      frames=bundle.frames;
      index=Math.max(0,frames.findIndex(f=>f.id===startStage));
    }).catch(()=>{error=true;}).then(render);
  }
  return {controls,select};
}
async function startMatchReplay(match,section=null){
  const stats=section?section==='stats':programmeQuery.get('sportsStats')==='1';
  const statsPeriod=programmeQuery.get('statsPeriod')==='firstHalf'?'firstHalf':'match';
  const timeline=section?section==='timeline':!stats&&programmeQuery.get('sportsTimeline')==='1';
  const standings=section?section==='standings':!stats&&!timeline&&programmeQuery.get('sportsStandings')==='1';
  const form=section?section==='form':!stats&&!timeline&&!standings&&programmeQuery.get('sportsForm')==='1';
  if(key(match)!==replayMatchKey||(!section&&!stats&&!timeline&&!form&&!standings&&programmeQuery.get('sportsReplay')!=='1'))return;
  const run={timer:null};replayRun=run;
  const meta=document.querySelector('#match-meta');
  const score=document.querySelector('#match-score');
  meta.textContent='Football · Demo replay · Loading';
  score.textContent='–';
  if(form||standings){
    const label=standings?'Standings':'Form and H2H';
    const chart=document.querySelector('#detail-chart');
    chart.replaceChildren();
    chart.setAttribute('aria-label','Momentum unavailable in pre-match demo');
    meta.textContent='Football · Demo '+label+' · Loading';
    timelineNote.textContent='Synthetic pre-match example, not a live feed.';
    try{
      const response=await fetch(standings?'./sports-standings-demo.json':'./sports-form-demo.json');
      if(!response.ok)throw new Error('Missing demo fixture');
      const bundle=await response.json();
      if(replayRun!==run||!matchDialog.open)return;
      timelineNote.textContent=standings?previewStandingsText(bundle,match,programmeQuery.get('standingsState')==='expired'):previewFormText(bundle,match);
      meta.textContent='Football · Pre-match demo · '+label;
    }catch{
      if(replayRun===run&&matchDialog.open)meta.textContent=standings?'Football · Demo standings unavailable':'Football · Demo form unavailable';
    }
    return;
  }
  try{
    const response=await fetch(section==='lineup'?'./sports-lineup-demo.json':stats?'./sports-statistics-demo.json':timeline?'./sports-timeline-demo.json':'./sports-replay-demo.json');
    if(!response.ok)throw new Error('Missing demo replay');
    const replay=await response.json();
    if(replayRun!==run||!matchDialog.open)return;
    if(replay?.mode!=='synthetic_offline'||replay.matchKey!==replayMatchKey||
       !Array.isArray(replay.frames)||replay.frames.length<1||replay.frames.length>20||
       !replay.frames.every(section==='lineup'?f=>['scheduled','live'].includes(f?.phase)&&validLineupSide(f.home)&&validLineupSide(f.away)&&(f.phase==='scheduled'||[f.home,f.away].every(side=>side.state!=='projected')):stats?statsFrameValid:timeline?timelineFrameValid:validReplayFrame))throw new Error('Invalid demo replay');
    let cursor=0;
    const render=()=>{
      if(replayRun!==run||!matchDialog.open)return;
      const frame=replay.frames[cursor++];
      if(stats){
        score.textContent=frame.score[0]===null?'–':frame.score.join(' : ');
        meta.textContent='Football · Demo statistics · '+(statsPeriod==='firstHalf'?'First half':'Whole match');
        const statText=headlineStats(frame[statsPeriod]);
        timelineNote.textContent=frame.state==='stale'?'Statistics feed interrupted; old values hidden.':
          statText?statText+' · Home : away · – means not reported.':'Statistics not available yet.';
        if(cursor<replay.frames.length)run.timer=setTimeout(render,2200);
        return;
      }
      if(timeline){
        score.textContent=frame.score.join(' : ');
        meta.textContent='Football · Demo timeline · '+(frame.state==='stale'?'Event feed interrupted':'Simulated live');
        timelineNote.textContent=frame.state==='fresh'?
          (frame.events.slice(-4).map(timelineLine).join(' · ')||'No demo events yet'):
          frame.state==='stale'?'Event history hidden until the feed recovers. Last shown score retained.':'Demo events not available yet.';
        if(cursor<replay.frames.length)run.timer=setTimeout(render,2200);
        return;
      }
      if(section==='lineup'){
        meta.textContent='Football · Demo lineup publication · '+replayPhases.get(frame.phase);
        timelineNote.textContent='Oyuncu adları örnektir. Kadro durumları bu senaryoda değişir.';
        renderLineupFrame(frame,match);
        if(cursor<replay.frames.length)run.timer=setTimeout(render,6000);
        return;
      }
      if(section==='odds')timelineNote.textContent='Illustrative odds replay. No live odds feed.';
      const odds=frame.oddsState==='fresh'?'Example home odds '+frame.homeWin.toFixed(2):replayOdds.get(frame.oddsState);
      score.textContent=frame.score[0]===null?'–':frame.score.join(' : ');
      meta.textContent=['Football','Demo replay',replayPhases.get(frame.phase),odds,
        'XI: '+replayLineups.get(frame.lineup.home)+' / '+replayLineups.get(frame.lineup.away)].join(' · ');
      if(cursor<replay.frames.length)run.timer=setTimeout(render,2200);
    };
    render();
  }catch{
    if(replayRun===run&&matchDialog.open){
      meta.textContent='Football · Demo replay unavailable';
      if(section)timelineNote.textContent='Örnek veri yüklenemedi.';
    }
  }
}
let matchEntryFocus=null;
matchDialog.addEventListener('close',()=>{
  if(matchDialog.open)return;
  stopMatchReplay();
  removeMatchPreviewNav();
  matchEntryFocus?.focus?.();
  matchEntryFocus=null;
});
function showMatchDetails(match,entry=null){
  stopMatchReplay();
  removeMatchPreviewNav();
  timelineNote.textContent=timelineDefaultText;
  document.querySelector('#match-title').textContent=match[1]+' vs '+match[2];
  document.querySelector('#match-meta').textContent=[match[0],match[4],match[7]?.detail,'Demo'].filter(Boolean).join(' · ');
  document.querySelector('#match-score').textContent=match[3];
  const chart=document.querySelector('#detail-chart');
  chart.replaceChildren();
  chart.setAttribute('aria-label',match[7]?'Momentum not available':'Illustrative match momentum');
  for(let i=0;!match[7]&&i<2;i++){
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('d',momentum(match,i));
    path.setAttribute('stroke',match[5+i]);
    path.setAttribute('stroke-width','3');
    path.setAttribute('fill','none');
    chart.append(path);
  }
  if(!matchDialog.open)matchDialog.showModal();
  if(!openMatchPreviewNav(match,entry))void startMatchReplay(match);
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-match]');
  const match=b&&matches[Number(b.dataset.match)];
  if(match)showMatchDetails(match);
});
document.querySelector('#match-close').addEventListener('click',()=>matchDialog.close());

function openLinkedMatch(){
  if(programmeMode||programmeQuery.get('sportsMatch')!=='1'||programmeQuery.get('flow')!=='unified')return;
  const start=programmeQuery.get('start');
  if(start!=='pre'&&start!=='live')return;
  const fixture=programmeQuery.get('fixture');
  if(fixture!==null&&fixture!=='clasico'&&fixture!=='london')return;
  if(fixture==='clasico'&&start!=='pre')return;
  const index=matches.findIndex(m=>key(m)===(fixture==='clasico'?scheduledDemoKey:replayMatchKey));
  if(index<0)return;
  const tab=programmeQuery.get('tab');
  const section=matchPreviewSections.some(([id])=>id===tab)?tab:start==='live'?'timeline':'overview';
  matchEntryFocus=document.querySelector('[data-match="'+index+'"]');
  showMatchDetails(matches[index],{stage:start==='live'?'live':'pre_match',section});
}

async function startProgrammePreview(){
  if(!programmeMode)return;
  const results=document.querySelector('#results');
  results.textContent='Loading demo programme…';
  try{
    const [response, presenter]=await Promise.all([fetch('./sports-programme-demo.json'),import('./programme-preview.mjs')]);
    if(!response.ok)throw new Error('Programme fixture unavailable');
    programmeSelection=presenter.mapProgramme(await response.json(),programmeQuery.get('programme'));
    matches.push(...programmeSelection.matches);
    filter();
    renderSaved();
  }catch{
    results.textContent='Demo programme unavailable';
  }
}
void startProgrammePreview();
openLinkedMatch();
