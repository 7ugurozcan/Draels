'use strict';
const {createFootballStandings}=require('../lib/football-standings.js');

function demoFootballStandings(){
  const table=createFootballStandings();
  const scope={source:'demo',competitionId:'demo-league',seasonId:'2026-27',stageId:'regular'};
  const sides=[{key:'demo:demo-arsenal',name:'Arsenal'},{key:'demo:demo-chelsea',name:'Chelsea'}];
  const observedAt=Date.parse('2026-12-14T08:00:00+03:00');
  const row=(teamId,name,rank,wins,draws,losses,goalsFor,goalsAgainst,points)=>
    ({teamId,name,rank,wins,draws,losses,played:wins+draws+losses,goalsFor,goalsAgainst,points});
  const rows=[row('demo-river','River Town',1,2,1,0,6,2,7),row('demo-arsenal','Arsenal',2,1,2,0,4,3,5),
    row('demo-chelsea','Chelsea',3,1,1,1,3,3,4),row('demo-port','Port City',4,0,0,3,2,7,0)];
  if(table.ingest({...scope,revision:1,observedAt,coverage:'complete',rows})!=='added')throw new Error('Invalid demo standings');
  const maxAgeMs=3600000;
  return {mode:'synthetic_offline',matchKey:'Football|Arsenal|Chelsea',scope,sides,
    current:table.view(scope,{now:observedAt+300000,maxAgeMs}),
    expired:table.view(scope,{now:observedAt+maxAgeMs+1,maxAgeMs})};
}
if(require.main===module)console.log(JSON.stringify(demoFootballStandings(),null,2));
module.exports={demoFootballStandings};
