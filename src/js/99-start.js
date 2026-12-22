// 99-start.js (shared): Startup calls and the boot reveal; window.__m (used by the tests). Must stay the LAST file.

linkRead();cloudInit();initMidiIfAllowed();// B-1013: the Connect MIDI button lives only in Settings
midiStatus();resize();coreReady.then(()=>{G.color=.2;});hubInfo();
if(!opt.onb)openScr('onb');
requestAnimationFrame(frame);
// Reveal the finished menu at once: images decoded, UI kit decoded, fonts loaded (or a hard timeout, so it never hangs).
{
 const BOOT_TIMEOUT=8000;
 const fontsReady=Promise.all(['9px "Press Start 2P"','12px Silkscreen','bold 12px Silkscreen','600 20px "Pixelify Sans"','700 20px "Pixelify Sans"'].map(f=>document.fonts.load(f).catch(()=>{})));
 const uiDecoded=Promise.all([...Object.values(UIIMG),...document.querySelectorAll('img[data-ui]')].map(i=>i.decode?i.decode().catch(()=>{}):0));
 const shown=()=>{drawLogo();document.documentElement.classList.remove('boot');loadLate();if(opt.input=='mic')setTimeout(aiPreload,1200);};// drawLogo again: the emblem may not have been decoded at the first draw (blank logo on an iPhone)
 Promise.race([Promise.all([coreReady,uiDecoded,fontsReady]),new Promise(r=>setTimeout(r,BOOT_TIMEOUT))])
  .then(()=>requestAnimationFrame(()=>requestAnimationFrame(shown)));
}
window.__m={SHOP,tryLook(id){tryOn=id;},ATKS,ATK_FLY,ATK_LAND,atkCols,shotSkin,lands,metaOn,metaSync,metaFreeze,metaEv,metaDraw,qToday,qList,questPick,xpLevel,xpFor,xpAdd,weekOf,utcDay,raceCode,raceRead,raceStart,raceAuto,raceSrc,lookStrip,heroSkin,nickOf,linkOpen,get WAL(){return WAL;},get RACE(){return RACE;},get ROOM(){return ROOM;},get linkLast(){return LINK_LAST;},im,earStart,EAR,earPick,earOn,buddySync,homeBuddySpot,hbAt,get OXY(){return [OX,OY,LW]},CHAPTERS,badgeChord,dayNum,buddyGoal,get hb(){return HB},celeAdd,celeShow,celeInfo,shareCard,drawCard,bossCardSpec,celeCardSpec,skRisk,bstate,endPanel,get card(){return CARD;},stageCleared,chBeaten,storyLock,offerDue,offerAuto,trialLeft,trialOver,trialInit,launchLeft,fmtLeft,LAUNCH_END,PWORLDS,cloudFeedback,playersText,PLAYERS_MIN,premWait,premium,needsPremium,premSt,payOn,payBuy,premCheck,premRestore,PAY,weakList,wkRemove,wkMastered,cloudSt,cloudOn,mergeProgress,cloudSync,cloudDirty,cloudStageClear,cloudEvent,nextChord,micStage,micHud,ai,aiOn,aiActive,aiPending,aiSpeedText,micAge,aiFits,scaleChords,chordVerdict,tipSeen,tipsAgain,coachLeave,coachSay,hintFor,nextStory,firstRun,levelAsk,goalAsk,pops,stageDone,a2hShow,a2hDue,get a2hEvt(){return a2hEvt;},set a2hEvt(v){a2hEvt=v;},isGtr,mcSteps,micKey,prismTrio,prismEcho,bossPhase,staticMech,badge,BADGES,MUSIC,musicWanted,musicTick,musicScreen,musicPlayer,MUSIC_BOOST,get master(){return master;},wakeAudio,get ac(){return ac;},stopMic,micMatch,micErrText,mc,logDay,BUD,HELP,PARTY,prog,splats,G,det,press,release,front,startStage,startBoss,hero,opt,story,storyTap,begin,toMenu,openScr,CH,stats,get T(){return T;},get inputNow(){return inputNow;},set inputNow(v){inputNow=v;},get STAGES(){return STAGES;},get BPM(){return BPM;},get BEAT(){return BEAT;},beatOff,wallNow,set ts(v){TS=v;},drawHud,storySrc,worldShot,openChord,signAt,streakScreen,get PB(){return PB;},get SQ(){return SQ;},endPanel,runEnd,victory,stars};
