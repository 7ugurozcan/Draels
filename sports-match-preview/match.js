(function preview(){
'use strict';
const D=window.MatchPreview, $=s=>document.querySelector(s);
const tabs=$('#match-tabs'), pane=$('#match-panel'), info=$('#match-aside');
let {match,tab}=D.readState(location.search), frame=0, filter='all', events='all', comparison='form';
const selected=new Map();
const live=()=>match==='live';
const f=()=>D.state(frame);
const m=()=>D.matches[match];
const tr=(x)=>Number(x).toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2});
const p=(t)=>`<p>${t}</p>`;
const chip=(s,extra='')=>`<span class="mp-chip ${extra}">${s}</span>`;
const header=(title,content,label='')=>`<article class="mp-card"><div class="mp-card-head"><h2>${title}</h2>${label}</div>${content}</article>`;
const list=(rows)=>`<dl class="mp-info">${rows.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
const table=(cols, rows, label, marked=()=>false)=>`<div class="mp-table-wrap"><table class="mp-table"><caption>${label}</caption><thead><tr>${cols.map(c=>`<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr ${marked(r)?'data-highlight':''}>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const esc=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[x]);
const scoreboardTeam=t=>`<div class="mp-team"><span style="--team:${t.color}" class="mp-badge" aria-hidden="true">${t.short}</span><strong>${t.name}</strong></div>`;
const eventsNow=()=>live()?[...D.initialEvents,...D.laterEvents.slice(0,frame)]:[];
function writeURL(){
 const url=new URL(location.href);url.searchParams.set('match',match);url.searchParams.set('tab',tab);history.replaceState(null,'',url);
}
function paintHeader(){
 const s=m(), g=f(), phase=live()?chip('● CANLI SİMÜLASYON','mp-chip-live'):chip('MAÇ ÖNCESİ','mp-chip-outline');
 const clock=live()?`<div class="mp-score">${g.score.join(' : ')}<small>${g.minute}′ · İkinci yarı</small></div>`:`<div class="mp-score">VS<small>${s.kickoff}</small></div>`;
 $('#scoreboard').innerHTML=`<div class="mp-board"><div class="mp-board-top">${phase}<span>${s.league} · ${s.round}</span></div><div class="mp-scoreline">${scoreboardTeam(s.home)}${clock}${scoreboardTeam(s.away)}</div><div class="mp-board-foot"><span>${s.venue}</span><span aria-hidden="true">·</span><span>${live()?'İlk yarı: 1–1':'Henüz başlamadı'}</span>${live()&&g.market==='stale'?chip('SON SKOR · AKIŞ KESİLDİ','mp-chip-live'):''}</div></div>`;
 for(const a of document.querySelectorAll('[data-match]')) a.setAttribute('aria-current',String(a.dataset.match===match));
 document.title=s.title+' | Draels Sports';
}
function controls(){
 if(!live())return header('Maç durumu',p('Maç henüz başlamadı. Skor, olay akışı ve canlı istatistik gösterilmez.'),chip('PLANLANDI','mp-chip-outline'));
 return header('Canlı akışı dene',`<p aria-live="polite">${f().minute}′ · ${f().note}</p><div class="mp-filters"><button type="button" class="mp-action" data-step="next" ${frame>=D.frames.length-1?'disabled':''}>Sonraki olay</button><button type="button" class="mp-action" data-step="reset" ${frame===0?'disabled':''}>Başa al</button></div>`,chip('SİMÜLASYON'));
}
function paintAside(){
 const s=m();
 info.innerHTML=controls()+header('Maç bilgileri',list([['Organizasyon',s.league],['Hafta',s.round],['Başlama',s.kickoff],['Saha',s.venue],['Hakem',s.ref],['Yayın','Bu demoda yok']]))+header('Hızlı geçiş',`<div class="mp-links"><button class="mp-action" data-jump="odds">Oranlar</button><button class="mp-action" data-jump="lineups">Kadro ve diziliş</button><button class="mp-action" data-jump="table">Lig tablosu</button></div>`);
}
function summary(){
 const s=m();
 return (live()
 ?header('Maçın özeti',`<p>${f().minute}′ · ${f().note}. İlk yarı skoru 1–1.</p>${eventList(eventsNow().slice(-4))}`)
 :header('Maç öncesi',`<p>${s.home.name} ile ${s.away.name} karşı karşıya. Başlama saati <strong>${s.kickoff}</strong>.</p><p>Kesin kadro bekleniyor. Canlı skor ve maç olayları başlamadan gösterilmiyor.</p>`))
 +header('Son beş karşılaşma',list([[s.home.name,s.home.form.join(' · ')],[s.away.name,s.away.form.join(' · ')]]));
}
function odds(){
 const cats=[['all','Tümü'],['main','Ana marketler'],['goals','Goller'],['half','İlk yarı'],['corners','Korner']];
 const {status,groups}=D.getMarkets(match,frame);
 const active=status==='open'||status==='pre';
 const explanation=status==='suspended'?'Market geçici olarak askıda. Eski oranlar seçilemez.':status==='stale'?'Güncel veri yok. Son bilinen fiyatlar gösterilmiyor.':'Oranlar yalnızca arayüz örneği. Buradaki seçimler gerçek kupon oluşturmaz.';
 const controls=`<div class="mp-filters" role="group" aria-label="Oran türü">${cats.map(([id,n])=>`<button type="button" class="mp-filter" data-filter="${id}" aria-pressed="${filter===id}">${n}</button>`).join('')}</div>`;
 const markets=groups.filter(g=>filter==='all'||g.group===filter).map(g=>`<div class="mp-market"><div class="mp-market-head"><strong class="mp-market-title">${g.label}</strong>${g.closed?chip('SONUÇLANDI','mp-chip-outline'):!active?chip(D.marketStatus[status],'mp-chip-live'):''}</div><div class="mp-market-actions">${g.options.map(([option,value])=>{const key=g.id+':'+option;return `<button type="button" class="mp-odd" data-odd="${key}" ${active?'':'disabled'} aria-pressed="${active&&selected.has(key)}" aria-label="${g.label}: ${option}${active?' '+tr(value):''}"><small>${option}</small><b>${active?tr(value):'—'}</b></button>`;}).join('')||'<span class="mp-compact">Bu market için aktif seçenek yok.</span>'}</div></div>`).join('');
 return header('Oranlar',p(explanation)+controls+markets,chip(D.marketStatus[status],active?'':'mp-chip-live'))+header('Örnek seçimler',`<div class="mp-selection" aria-live="polite">${[...selected.values()].map(s=>chip(s)).join('')||'<span class="mp-muted">Henüz örnek seçim yok.</span>'}</div><p>Hesap, bahis gönderimi ve ödeme yok.</p>`);
}
function renderPitch(t,reverse){
 const [g,...field]=t.players, shape=t.system.split('-').map(Number), rows=[[g]];let i=0;
 for(const n of shape){rows.push(field.slice(i,i+n));i+=n;}
 if(reverse)rows.reverse();
 return `<div class="mp-pitch-team" aria-label="${t.name} ${t.system}">${rows.map(row=>`<div class="mp-formation">${row.map(([n,name])=>`<span class="mp-player"><b>${n}</b>${name}</span>`).join('')}</div>`).join('')}</div>`;
}
function lineups(){
 const s=m();
 if(!live())return header('Kadro bekleniyor',`<p>Resmî ilk 11 ve yedekler açıklanmadı. Gerçek oyuncu dizilimi uydurulmuyor.</p>${list([['Ev sahibi örnek taktik',s.home.system],['Deplasman örnek taktik',s.away.system],['Kadro durumu','Açıklanmadı']])}<div class="mp-note">Taktik şablonu tahmindir; kesin kadro değildir.</div>`,chip('KESİNLEŞMEDİ','mp-chip-outline'));
 const bench=t=>header(t.name+' · Yedekler',table(['No','Oyuncu','Pozisyon'],t.bench,'Örnek oyuncular'));
 return header('Saha dizilişi',`<p>${s.home.name} ${s.home.system} · ${s.away.name} ${s.away.system}. Örnek oyuncu isimleri.</p><div class="mp-pitch">${renderPitch(s.home,false)}${renderPitch(s.away,true)}</div>`,chip('DEMO 11’LER'))+bench(s.home)+bench(s.away);
}
function eventList(rows){
 return `<ol class="mp-events">${rows.map(([minute,type,note])=>`<li><time>${minute}′</time><div><strong>${type}</strong><span>${note}</span></div></li>`).join('')}</ol>`;
}
function timeline(){
 if(!live())return header('Henüz maç olayı yok',p('Maç başlayınca gol, kart, değişiklik ve dönem olayları burada görünecek.'),chip('MAÇ ÖNCESİ','mp-chip-outline'));
 const filters=[['all','Tümü'],['goal','Gol'],['card','Kart'],['change','Değişiklik']];
 const patterns={goal:/gol/i,card:/kart/i,change:/değişiklik/i};
 const options=`<div class="mp-filters" aria-label="Olay türü">${filters.map(([id,t])=>`<button class="mp-filter" data-event="${id}" aria-pressed="${events===id}">${t}</button>`).join('')}</div>`;
 const rows=eventsNow().filter(row=>events==='all'||patterns[events].test(row[1])).reverse();
 return header('Olay akışı',options+(rows.length?eventList(rows):p('Bu türde henüz olay yok.')));
}
function stats(){
 if(!live())return header('Canlı istatistik henüz yok',p('Maç başlamadı. Sezon ve geçmiş karşılaşma bilgileri Form ve H2H sekmesinde.'),chip('BEKLENİYOR','mp-chip-outline'));
 const rows=m().stats.map(([label,aa,bb,unit])=>{const b=label==='İsabetli şut'&&frame>=2?bb+1:bb, a=aa;
 return `<div class="mp-row"><b>${a}${unit}</b><div>${label}<div class="mp-progress" aria-hidden="true"><i style="width:${100*a/(a+b)}%"></i><i style="width:${100*b/(a+b)}%"></i></div></div><b>${b}${unit}</b></div>`;}).join('');
 return header('Maç istatistikleri',p(`${m().home.name} · ${m().away.name}`)+rows,chip(f().market==='stale'?'SON BİLİNEN DEMO':'DEMO VERİ'));
}
function form(){
 const rows=comparison==='form'?m().formRows:m().h2h;
 return header('Form ve karşılıklı maçlar',`<div class="mp-filters"><button class="mp-filter" data-compare="form" aria-pressed="${comparison==='form'}">Son maçlar</button><button class="mp-filter" data-compare="h2h" aria-pressed="${comparison==='h2h'}">Aralarındaki maçlar</button></div>`+table(['Ev sahibi','Deplasman','Skor','Tarih'],rows,comparison==='form'?'Örnek geçmiş sonuçlar':'Örnek H2H sonuçları'));
}
function league(){
 const s=m();return header('Puan durumu',p(s.league)+table(['#','Takım','O','P'],s.table.map((row,i)=>[i+1,...row]),'Örnek sıralama (ilk 5)',r=>[s.home.name,s.away.name].includes(r[1])),chip('ÖRNEK'));
}
const render={overview:summary,odds,lineups,timeline,stats,form,table:league};
function paintTabFocus(focus=false){
 for(const b of tabs.querySelectorAll('[data-tab]')){
  const on=b.dataset.tab===tab;b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;
  if(on&&focus){b.focus({preventScroll:true});b.scrollIntoView({block:'nearest',inline:'nearest'});}
 }
 pane.setAttribute('aria-labelledby','mp-tab-'+tab);
}
function paintPanel(){pane.innerHTML=render[tab]();}
function chooseTab(n, focus=true){
 if(!Object.hasOwn(render,n))return;tab=n;writeURL();paintTabFocus(focus);paintPanel();
}
function keepFocus(attr,value){
 const control=[...pane.querySelectorAll('['+attr+']')].find(e=>e.getAttribute(attr)===value);
 if(control)control.focus({preventScroll:true});
}
tabs.innerHTML=D.tabs.map(([id,t])=>`<button type="button" class="mp-action" role="tab" id="mp-tab-${id}" aria-controls="match-panel" data-tab="${id}">${t}</button>`).join('');
tabs.addEventListener('keydown',e=>{
 const key=e.key;if(!['ArrowLeft','ArrowRight','Home','End'].includes(key))return;e.preventDefault();
 const order=D.tabs.map(x=>x[0]);const j=order.indexOf(tab);
 chooseTab(key==='Home'?order[0]:key==='End'?order.at(-1):order[(j+(key==='ArrowRight'?1:order.length-1))%order.length]);
});
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.tab||b.dataset.jump){chooseTab(b.dataset.tab||b.dataset.jump);return;}
 if(b.dataset.step&&live()){
  frame=b.dataset.step==='reset'?0:Math.min(frame+1,D.frames.length-1);
  selected.clear();paintHeader();paintAside();paintPanel();
  (info.querySelector('button[data-step="'+b.dataset.step+'"]:not(:disabled)')||info.querySelector('button[data-step]:not(:disabled)'))?.focus({preventScroll:true});
  return;
 }
 if(b.dataset.filter){filter=b.dataset.filter;paintPanel();keepFocus('data-filter',filter);return;}
 if(b.dataset.event){events=b.dataset.event;paintPanel();keepFocus('data-event',events);return;}
 if(b.dataset.compare){comparison=b.dataset.compare;paintPanel();keepFocus('data-compare',comparison);return;}
 if(b.dataset.odd&&!b.disabled){
  const [group,o]=b.dataset.odd.split(':'); const market=D.getMarkets(match,frame).groups.find(g=>g.id===group);
  if(!market||market.closed||!market.options.some(([x])=>x===o))return;
  const k=b.dataset.odd;
  if(selected.has(k))selected.delete(k);else {
   for(const prev of selected.keys())if(prev.startsWith(group+':'))selected.delete(prev);
   selected.set(k,esc(market.label+' · '+o));
  }
  paintPanel();keepFocus('data-odd',k);
 }
});
paintHeader();paintTabFocus();paintPanel();paintAside();
})();
