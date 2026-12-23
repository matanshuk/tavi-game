// 95-league.js (gameplay): The weekly league (B-1145): the table of the week in groups of up to 15 by XP, the friends' table, this week against last week. The server puts the groups together and decides who moves up (league_sync in db/schema.sql).
let LG=null,lgBusy=false;
async function leagueLoad(){if(lgBusy)return;lgBusy=true;const g=await metaCall('league_sync',{p_xp:Math.floor((prog.wx||{})[weekOf(utcDay())]||0)});lgBusy=false;LG=g&&!g.error?g:{bad:1};if(scrKey=='league'&&!$('scr').hidden)leagueDraw();}
// the rows; after the third a line shows where the way up to the next league begins
const leagueRows=(L,up)=>el('div',{class:'crows lgRows'},...L.flatMap((r,i)=>[up&&i==LEAGUE_UP?el('div',{class:'lgCut'},'\u25b2 '+up):null,el('div',{class:'lgRow'+(r.me?' me':'')+(up&&i<LEAGUE_UP&&r.xp>0?' up':'')},el('b',{},String(i+1)),lookPic(r.skin,1,true),el('span',{},nickOf(r.na,r.nb)),el('em',{},r.xp+' XP'))]));
function leagueDraw(){const B=$('lgBox');if(!B)return;B.replaceChildren();
 if(!LG){B.append(el('p',{class:'note'},'...'));return;}
 if(LG.bad){B.append(el('p',{class:'note'},'No connection'),btn('Try again',()=>{LG=null;leagueDraw();leagueLoad();}));return;}
 if(LG.out){B.append(el('p',{class:'note'},'You left the league'),btn('Join',async()=>{await metaCall('league_leave',{p_out:false});LG=null;leagueDraw();leagueLoad();},'go'));return;}
 B.append(el('div',{class:'lgHead'},el('img',{src:UIK[LG.league==0?'medal_bronze':LG.league==1?'medal_silver':'medal_gold'],alt:''}),el('b',{},LEAGUES[LG.league]),el('span',{},fmtLeft(Math.max(0,LG.ends*1000-Date.now())))));
 if(LG.last&&LG.last.up)B.append(el('div',{class:'raceMsg'},'\u25b2 You moved up!'));
 B.append(leagueRows(LG.rows||[],LEAGUES[LG.league+1]));
 const seen=new Set((LG.rows||[]).map(r=>r.na+'.'+r.nb));// B-1151: the friends' own table only when it says something new
 if((LG.friends||[]).length>1&&LG.friends.some(r=>!seen.has(r.na+'.'+r.nb)))B.append(el('div',{class:'lab'},'Friends'),leagueRows(LG.friends));
 B.append(btn('Leave',async()=>{await metaCall('league_leave',{p_out:true});LG=null;leagueDraw();leagueLoad();},'ghost lgLeave'));}
SCR.league=B=>{$('scrT').textContent='League';if(!metaOn()){toMenu();return;}if(!cloudSt.user){B.append(signNote('Sign in to join'));return;}
 const box=el('div',{id:'lgBox',style:'display:grid;gap:10px'});B.append(box);LG=null;leagueDraw();leagueLoad();};
