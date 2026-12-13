const labels=new Map([
  ['football','Football'],['basketball','Basketball'],['volleyball','Volleyball'],['ice-hockey','Ice hockey'],
  ['handball','Handball'],['tennis','Tennis'],['american-football','American football'],
  ['snooker','Snooker'],['mma','MMA'],['table-tennis','Table tennis']
]);
const viewNames=new Map([
  ['today','Today'],['tomorrow','Tomorrow'],['future','Later programme'],['live','Simulated live'],
  ['results','Results'],['notices','Match notices']
]);
const states=new Map([
  ['scheduled','Scheduled'],['live','Simulated live'],['finished','Full time'],['postponed','Postponed'],
  ['cancelled','Cancelled'],['abandoned','Abandoned'],['awaiting_update','Awaiting status']
]);
const dateKey=/^\d{4}-\d{2}-\d{2}$/;
const identifier=/^[a-z][a-z0-9-]{0,31}:[A-Za-z0-9_-]{1,96}$/;
const format=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Istanbul',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const safeString=x=>typeof x==='string'&&x.trim()&&x.length<=120&&!/[\x00-\x1f\x7f]/.test(x);
const validScore=x=>x===null||(Array.isArray(x)&&x.length===2&&x.every(n=>Number.isSafeInteger(n)&&n>=0));

export function mapProgramme(replay, requestedView) {
  const view=viewNames.has(requestedView)?requestedView:'today';
  if(replay?.mode!=='synthetic_offline'||replay.timezone!=='Europe/Istanbul'||
     !dateKey.test(replay.today)||!Array.isArray(replay.programme)||!replay.programme.length||replay.programme.length>31)
    throw new Error('Invalid programme fixture');
  const groups=new Map([...viewNames.keys()].map(k=>[k,[]]));
  const matches=[], seen=new Set();
  function add(cards, group, phaseSet) {
    if(!Array.isArray(cards)||cards.length>250||matches.length+cards.length>500)throw new Error('Invalid programme group');
    for(const x of cards){
      if(typeof x?.key!=='string'||!identifier.test(x.key)||seen.has(x.key)||!phaseSet.includes(x.state)||
        !labels.has(x.sport)||!safeString(x.competition?.name)||!safeString(x.home?.name)||!safeString(x.away?.name)||
        !Number.isSafeInteger(x.startTime)||x.startTime<0||x.startTime>8640000000000000||!validScore(x.score)||
        (x.score!==null&&!['live','finished'].includes(x.state)))throw new Error('Invalid programme card');
      seen.add(x.key);
      const status=states.get(x.state);
      const statusText=x.state==='scheduled'?status+' '+format.format(x.startTime)+' TRT':status;
      matches.push([
        labels.get(x.sport),x.home.name,x.away.name,x.score?.join(' : ')??'–',
        x.competition.name+' · '+statusText,'#f36b76','#7e9dff',
        Object.freeze({key:x.key,league:x.competition.name,label:statusText})
      ]);
      groups.get(group).push(x.key);
    }
  }
  const seenDates=new Set();
  replay.programme.forEach((row,i)=>{
    if(typeof row?.date!=='string'||!dateKey.test(row.date)||seenDates.has(row.date)||(i===0&&row.date!==replay.today))
      throw new Error('Invalid programme date');
    seenDates.add(row.date);
    add(row.cards,['today','tomorrow'][i]??'future',['scheduled']);
  });
  add(replay.live,'live',['live']);
  add(replay.results,'results',['finished']);
  add(replay.notices,'notices',['postponed','cancelled','abandoned']);
  add(replay.awaitingUpdate,'notices',['awaiting_update']);
  return { matches, visible:new Set(groups.get(view)), label:viewNames.get(view), view };
}
