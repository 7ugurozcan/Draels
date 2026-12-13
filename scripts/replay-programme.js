'use strict';
const { createFixtureIndex } = require('../lib/sports-fixture-index.js');
const { createFixtureDirectory } = require('../lib/sports-fixture-directory.js');
const { createProgrammeCards } = require('../lib/sports-programme-cards.js');

function demoProgramme() {
  const now = Date.parse('2026-12-14T12:00:00+03:00');
  const index=createFixtureIndex(), directory=createFixtureDirectory();
  const rows=[
    ['1','football','north','Demo Northern League','North City','River A','scheduled',3600000],
    ['2','football','north','Demo Northern League','River B','East Town','scheduled',90000000],
    ['3','basketball','court','Demo Court League','Forest Hoops','East Hoops','live',-1200000,42,38],
    ['4','football','cup','Demo Cup','Hill United','River City','finished',-12000000,2,1],
    ['5','football','cup','Demo Cup','Old City','Mountain FC','postponed',7200000],
    ['6','football','cup','Demo Cup','Lakeside FC','Valley Athletic','scheduled',259200000]
  ];
  for(const [eventId,sport,leagueId,leagueName,homeName,awayName,phase,offset,homeScore=null,awayScore=null] of rows) {
    index.ingest({ source:'demo', eventId, revision:1, phase, startsAt:now+offset, homeScore, awayScore });
    directory.ingest({ source:'demo', eventId, revision:1, sport, competition:{id:leagueId,name:leagueName},
      home:{id:eventId+'-h',name:homeName},away:{id:eventId+'-a',name:awayName} });
  }
  return { ...createProgrammeCards(index,directory).view({now,days:4}), mode:'synthetic_offline', snapshotAt:now };
}
if(require.main===module)console.log(JSON.stringify(demoProgramme(),null,2));
module.exports={demoProgramme};
