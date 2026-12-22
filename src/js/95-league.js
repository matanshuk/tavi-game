// 95-league.js (gameplay): The weekly league (B-1145): the table of the week in groups of up to 15 by XP, the friends' table, this week against last week. The server puts the groups together and decides who moves up (league_sync in db/schema.sql).
let LG=null,lgBusy=false;
async function leagueLoad(){if(lgBusy)return;lgBusy=true;const g=await metaCall('league_sync',{p_xp:Math.floor((prog.wx||{})[weekOf(utcDay())]||0)});lgBusy=false;LG=g&&!g.error?g:{bad:1};if(scrKey=='league'&&!$('scr').hidden)leagueDraw();}
const leagueRows=L=>el('div',{class:'crows lgRows'},...L.map((r,i)=>el('div',{class:'lgRow'+(r.me?' me':'')+(i<LEAGUE_UP&&r.xp>0?' up':'')},el('b',{},String(i+1)),lookPic(r.skin,1,true),el('span',{},nickOf(r.na,r.nb)+(r.me?' (you)':'')),el('em',{},r.xp+' XP'))));
function leagueDraw(){const B=$('lgBox');if(!B)return;B.replaceChildren();
 if(!LG){B.append(el('p',{class:'note'},'Loading the table...'));return;}
 if(LG.bad){B.append(el('p',{class:'note'},'Could not load the table. Check your connection.'),btn('Try again',()=>{LG=null;leagueDraw();leagueLoad();}));return;}
 if(LG.out){B.append(el('p',{class:'note'},'You are not in the league. Your XP and level go on as usual.'),btn('Join the league',async()=>{await metaCall('league_leave',{p_out:false});LG=null;leagueDraw();leagueLoad();},'go'));return;}
 const w=weekOf(utcDay()),now=Math.floor((prog.wx||{})[w]||0),was=Math.floor((prog.wx||{})[w-1]||0);
 B.append(el('div',{class:'lab'},LEAGUES[LG.league]+' league \u00b7 ends in '+fmtLeft(Math.max(0,LG.ends*1000-Date.now()))),leagueRows(LG.rows||[]),
  el('p',{class:'note'},LG.league<LEAGUES.length-1?'The top '+LEAGUE_UP+' move up to '+LEAGUES[LG.league+1]+'. Nobody moves down.':'This is the highest league.'));
 if(LG.last)B.append(el('p',{class:'note'},'Last week: place '+LG.last.rank+' in '+LEAGUES[LG.last.league]+' with '+LG.last.xp+' XP'+(LG.last.up?'. You moved up!':'.')));
 B.append(el('div',{class:'lab'},'You this week'),el('p',{class:'note'},now+' XP. Last week: '+was+' XP.'+(was?(now>=was?' You are ahead of yourself!':' '+(was-now)+' to go to pass it.'):'')));
 B.append(el('div',{class:'lab'},'Friends'),(LG.friends||[]).length>1?leagueRows(LG.friends):el('p',{class:'note'},'Invite a friend from the Race screen and you will see each other here.'),btn('Leave the league',async()=>{await metaCall('league_leave',{p_out:true});LG=null;leagueDraw();leagueLoad();},'ghost lgLeave'));}
SCR.league=B=>{$('scrT').textContent='League';if(!metaOn()){toMenu();return;}if(!cloudSt.user){B.append(signNote('Sign in to join the weekly league.'));return;}
 const box=el('div',{id:'lgBox',style:'display:grid;gap:10px'});B.append(box);LG=null;leagueDraw();leagueLoad();};
