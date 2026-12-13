'use strict';
(function(root,factory){const data=factory();if(typeof module==='object'&&module.exports)module.exports=data;else root.MatchPreview=data;})(globalThis,function(){
const tabs=[['overview','Özet'],['odds','Oranlar'],['lineups','Kadro'],['timeline','Olaylar'],['stats','İstatistik'],['form','Form ve H2H'],['table','Puan Durumu']];
const team=(name,short,color,coach,system,players,bench,form)=>({name,short,color,coach,system,players,bench,form});
const matches={
 live:{title:'Arsenal – Chelsea',league:'İngiltere · Premier Lig',code:'PL',round:'16. hafta',kickoff:'13 Aralık · 21.45 TRT',venue:'Emirates Stadium · Londra',ref:'A. Morgan (örnek)',home:team('Arsenal','ARS','#922f32','Alex Carter','4-3-3',[[1,'Turner'],[4,'Brooks'],[5,'Ward'],[6,'Reed'],[3,'Lewis'],[8,'Grant'],[10,'Miller'],[14,'Hayes'],[7,'Cole'],[9,'Bennett'],[11,'Wright']],[[12,'Parker','Kaleci'],[16,'Cooper','Defans'],[17,'Clarke','Orta saha'],[19,'Hughes','Forvet']],['G','G','B','G','M']),away:team('Chelsea','CHE','#263e7e','Jordan Ellis','4-2-3-1',[[1,'Palmer'],[2,'Frost'],[4,'Gray'],[5,'Young'],[3,'Lowe'],[6,'King'],[8,'Fisher'],[7,'Mason'],[10,'Hunter'],[11,'Hill'],[9,'Long']],[[13,'Green','Kaleci'],[18,'Shaw','Defans'],[20,'Cook','Orta saha'],[22,'Scott','Forvet']],['B','G','G','M','G']),stats:[['Topa sahip olma',56,44,'%'],['Toplam şut',13,9,''],['İsabetli şut',5,3,''],['Korner',6,4,''],['Sarı kart',1,2,''],['Faul',9,12,'']],formRows:[['Arsenal', 'Aston Villa','2–0','08 Aralık'],['Chelsea','Everton','1–1','07 Aralık'],['Arsenal','Brighton','3–1','04 Aralık'],['Chelsea','Fulham','2–0','03 Aralık']],h2h:[['Chelsea','Arsenal','1–1','16 Ağustos'],['Arsenal','Chelsea','2–0','10 Mayıs'],['Chelsea','Arsenal','1–2','18 Ocak']],table:[['Liverpool',15,34],['Arsenal',15,32],['Man. City',15,31],['Chelsea',15,28],['Brighton',15,26]]},
 pre:{title:'Barcelona – Real Madrid',league:'İspanya · La Liga',code:'LL',round:'17. hafta',kickoff:'19 Aralık · 23.00 TRT',venue:'Barcelona · Ev sahibi saha',ref:'Henüz açıklanmadı',home:team('Barcelona','BAR','#73345c','Marcos Vidal','4-3-3',[],[],['G','B','G','G','M']),away:team('Real Madrid','RMA','#58516c','Diego Herrera','4-2-3-1',[],[],['G','G','G','M','B']),stats:[],formRows:[['Barcelona','Villarreal','2–0','12 Aralık'],['Real Madrid','Sevilla','3–1','11 Aralık'],['Barcelona','Girona','1–1','08 Aralık'],['Real Madrid','Valencia','2–0','07 Aralık']],h2h:[['Real Madrid','Barcelona','2–2','17 Mayıs'],['Barcelona','Real Madrid','1–0','10 Ocak'],['Real Madrid','Barcelona','2–1','26 Ekim']],table:[['Barcelona',16,37],['Real Madrid',16,36],['Atlético Madrid',16,31],['Villarreal',16,29],['Athletic Club',16,27]]}
};
const frames=[
 {minute:67,score:[2,1],market:'open',odds:[1.54,3.90,6.80],note:'İkinci yarı devam ediyor'},
 {minute:68,score:[2,1],market:'suspended',odds:[1.54,3.90,6.80],note:'Kritik pozisyon nedeniyle market duraklatıldı'},
 {minute:69,score:[2,2],market:'open',odds:[2.65,2.15,3.40],note:'Gol onaylandı; skor ve oranlar güncellendi'},
 {minute:69,score:[2,2],market:'stale',odds:[2.65,2.15,3.40],note:'Veri akışı kesildi; son doğrulanan demo skor gösteriliyor'},
 {minute:71,score:[2,2],market:'open',odds:[2.80,2.05,3.65],note:'Akış geri geldi; güncel anlık görüntü alındı'}
];
const initialEvents=[[12,'Gol','Ev sahibi · C. Bennett'],[29,'Sarı kart','Deplasman · A. Frost'],[35,'Gol','Deplasman · J. Long'],[45,'Devre arası','İlk yarı skoru 1–1'],[53,'Gol','Ev sahibi · S. Cole'],[62,'Oyuncu değişikliği','Ev sahibi · H. Wright ↔ D. Hughes'],[65,'Sarı kart','Deplasman · D. Gray'],[66,'Korner','Ev sahibi · Arsenal']];
const laterEvents=[[68,'Oyun durdu','Gol pozisyonu inceleniyor'],[69,'Gol onaylandı','Deplasman · Chelsea, skor 2–2'],[69,'Veri kesintisi','Skor işaretlendi ve oranlar kapandı'],[71,'Akış yeniden bağlandı','Güncel demo görüntü alındı']];
const marketStatus={open:'Açık',suspended:'Askıda',stale:'Veri kesildi',pre:'Maç öncesi'};
function readState(search){const p=new URLSearchParams(search);const match=p.get('match')==='pre'?'pre':'live';return {match,tab:tabs.some(x=>x[0]===p.get('tab'))?p.get('tab'):'overview'};}
function state(frame){return frames[Number.isInteger(frame)&&frame>=0&&frame<frames.length?frame:0];}
function getMarkets(mode,frame){
 const f=state(frame);const status=mode==='pre'?'pre':f.market;const live=mode==='live'; const names=matches[mode].home.name;
 return {status,groups:[
 {id:'result',label:'Maç Sonucu',group:'main',options:[['1',(live?f.odds[0]:2.12)],['X',(live?f.odds[1]:3.55)],['2',(live?f.odds[2]:3.10)]]},
 {id:'total',label:'Toplam Gol · '+(live?'4,5':'2,5'),group:'goals',options:[['Alt',live?1.95:2.08],['Üst',live?1.85:1.70]]},
 {id:'double',label:'Çifte Şans',group:'main',options:[['1X',1.42],['12',1.37],['X2',1.74]]},
 {id:'btts',label:'Karşılıklı Gol',group:'goals',options:live?[]:[['Var',1.61],['Yok',2.15]],closed:live},
 {id:'half',label:live?'İlk yarı sonucu':'İlk yarı · 1X2',group:'half',options:live?[]:[['1',2.44],['X',2.18],['2',3.73]],closed:live},
 {id:'corners',label:'Korner · '+(live?'11,5':'9,5'),group:'corners',options:[['Alt',1.83],['Üst',1.88]]}
 ]};
}
return {tabs,matches,frames,initialEvents,laterEvents,marketStatus,readState,state,getMarkets};
});
