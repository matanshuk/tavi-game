// 70-viewport.js (phone layout): The frame loop, resize, and the phone rotation prompt.
let TS=1;function frame(ts){const dt=Math.min(.05,(ts-last)/1000)*TS;last=ts;try{syncRot();syncSnd();musicTick();update(dt);draw();}catch(e){console.error(e);}requestAnimationFrame(frame);}
// B-1153: the button bar stays inside the strip of ground under the characters' feet, however small the stage gets (on-screen keys, the answer bar), so it never covers them.
// BARL, BARR: the free part of that strip in game px (the beat bar and the mic line go there, see hudZone)
let BARL=0,BARR=W;
function barFit(sc,r){const top=(OY+FY+3)*sc,hh=Math.max(28,Math.min(46,Math.floor(r.height-top-6)));document.documentElement.style.setProperty('--btnH',hh+'px');document.documentElement.style.setProperty('--toastT',Math.ceil((OY+hudRow()+12)*sc)+'px');
 const q=$('btns').getBoundingClientRect(),e=$('earBar'),z=e.classList.contains('over')&&!e.hidden?e.getBoundingClientRect():null;
 BARL=q.width?(q.right-r.left)/sc-OX:VX0;BARR=z&&z.width?(z.left-r.left)/sc-OX:VX1;}
function resize(){
 // Scale is the same as before (play area fits the box, uniform); the canvas covers the whole box, so the rest is filled with scenery, not bars.
 const r=$('box').getBoundingClientRect(),sc=Math.min(r.width/W,r.height/H);if(!(sc>0))return;
 LW=Math.max(W,Math.ceil(r.width/sc));LH=Math.max(H,Math.ceil(r.height/sc));OX=Math.floor((r.width/sc-W)/2);OY=Math.floor((r.height/sc-H)/2);
 VX0=-OX;VX1=LW-OX;VY0=-OY;VY1=LH-OY;
 if(cw.width!=LW||cw.height!=LH){cw.width=cl.width=LW;cw.height=cl.height=LH;g.imageSmoothingEnabled=false;cx.imageSmoothingEnabled=false;buildStars();}
 cw.style.width=ch.style.width=LW*sc+'px';cw.style.height=ch.style.height=LH*sc+'px';
 barFit(sc,r);
 dpr=Math.min(2,devicePixelRatio||1);ch.width=Math.max(1,Math.round(LW*sc*dpr));ch.height=Math.max(1,Math.round(LH*sc*dpr));K=ch.width/LW;
}
// Phones only (touch screen, short side 500 px or less): menus work in both orientations with no prompt (B-32); only a stage or boss fight needs landscape.
// A phone held upright when a stage starts gets the full-screen rotate screen, and the run pauses until it is turned; once sideways it can stay sideways.
const coarse=matchMedia('(pointer:coarse)');let rotPaused=false,frWant=false,turnT=0;// frWant (B-1114): the first tap of the first run, before the story: a phone held upright is asked to turn it now
// Everything that belongs to a stage or boss wants landscape: play, story scenes, the results board, the pause and chord-help screens (B-27). The menu screens want nothing.
const wantsLandscape=()=>!!setOver||frWant||playing()||G.state=='story'||G.state=='dying'||G.state=='win'||G.state=='over'||!$('story').hidden||!$('over').hidden||!$('pz').hidden||!$('cp').hidden;
// Android Chrome: in full-screen the page can lock landscape for the run (iOS Safari can't). It needs a recent tap, so it is tried as the stage starts; every failure is ignored.
const ANDROID=/Android/i.test(navigator.userAgent);let orLocked=false;
function lockLandscape(on){if(!ANDROID||!screen.orientation||!screen.orientation.lock||orLocked==on)return;orLocked=on;
 try{if(on){const fs=document.documentElement.requestFullscreen?document.documentElement.requestFullscreen():Promise.reject();fs.then(()=>screen.orientation.lock('landscape')).catch(()=>{orLocked=false;});}
 else{screen.orientation.unlock();if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});}}catch(e){orLocked=false;}}
function syncRot(){const phone=coarse.matches&&Math.min(innerWidth,innerHeight)<=500,port=innerHeight>innerWidth,play=playing(),land=wantsLandscape();
 const need=phone&&land&&port,r=$('rot');
 if(r.classList.contains('show')!=need){r.classList.toggle('show',need);
  if(need&&frWant&&!turnT){turnT=performance.now();cloudEvent('turn_ask');}else if(!need&&turnT>0&&!port){cloudEvent('turn_ok',{secs:Math.round((performance.now()-turnT)/1000)});turnT=-1;}}// B-1160: how many new players leave at this screen
 if(r.dataset.want!='landscape'){r.dataset.want='landscape';$('rotT').innerHTML='<b>Turn your phone sideways</b>to play (landscape)';}
 if(phone)lockLandscape(land);
 if(need&&play&&!G.paused){G.paused=true;rotPaused=true;$('pz').hidden=true;releaseAll();}
 else if(!need&&rotPaused){rotPaused=false;if(G.paused&&playing())pause(false);}}
// B-39: the on-screen keys' height follows the screen as it is NOW (it was fixed when the keys were switched on, so a stage started while the phone was still upright kept the tall portrait keys after turning sideways).
function syncKbH(){const on=kb.classList.contains('on'),port=innerHeight>innerWidth;
 document.documentElement.style.setProperty('--kbh',on?(port?Math.round(Math.min(innerHeight*.34,innerHeight-innerWidth*9/16-20)):Math.min(150,Math.round(innerHeight*.24)))+'px':'0px');}
function relayout(){syncKbH();resize();if(kb.classList.contains('on'))buildKb();}
new ResizeObserver(resize).observe($('box'));addEventListener('resize',relayout);
addEventListener('orientationchange',()=>{relayout();setTimeout(relayout,350);});// iOS reports the new size a moment late


// B-42: the blurred copy behind the story frame follows the frame
$('sImg').addEventListener('load',()=>{$('sBg').src=$('sImg').src;});
