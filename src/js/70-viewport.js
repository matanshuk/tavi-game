// 70-viewport.js (phone layout): The frame loop, resize, and the phone rotation prompt.
let TS=1;function frame(ts){const dt=Math.min(.05,(ts-last)/1000)*TS;last=ts;try{syncRot();syncSnd();update(dt);draw();}catch(e){console.error(e);}requestAnimationFrame(frame);}
function resize(){
 // Scale is the same as before (play area fits the box, uniform); the canvas covers the whole box, so the rest is filled with scenery, not bars.
 const r=$('box').getBoundingClientRect(),sc=Math.min(r.width/W,r.height/H);if(!(sc>0))return;
 LW=Math.max(W,Math.ceil(r.width/sc));LH=Math.max(H,Math.ceil(r.height/sc));OX=Math.floor((r.width/sc-W)/2);OY=Math.floor((r.height/sc-H)/2);
 VX0=-OX;VX1=LW-OX;VY0=-OY;VY1=LH-OY;
 if(cw.width!=LW||cw.height!=LH){cw.width=cl.width=LW;cw.height=cl.height=LH;g.imageSmoothingEnabled=false;cx.imageSmoothingEnabled=false;buildStars();}
 cw.style.width=ch.style.width=LW*sc+'px';cw.style.height=ch.style.height=LH*sc+'px';
 dpr=Math.min(2,devicePixelRatio||1);ch.width=Math.max(1,Math.round(LW*sc*dpr));ch.height=Math.max(1,Math.round(LH*sc*dpr));K=ch.width/LW;
}
// Phones only (touch screen, short side 500 px or less): menus are portrait, runs and boss fights are landscape.
// When the phone is the wrong way round a full-screen rotate screen shows, and a run pauses until it is turned.
const coarse=matchMedia('(pointer:coarse)');let rotPaused=false;
// Everything that belongs to a stage or boss wants landscape: play, story scenes, the results board, the pause and chord-help screens (B-27). Only the menu screens want portrait.
const wantsLandscape=()=>playing()||G.state=='story'||G.state=='dying'||G.state=='win'||G.state=='over'||!$('story').hidden||!$('over').hidden||!$('pz').hidden||!$('cp').hidden;
function syncRot(){const phone=coarse.matches&&Math.min(innerWidth,innerHeight)<=500,port=innerHeight>innerWidth,play=playing(),land=wantsLandscape();
 const need=phone&&(land?port:!port),r=$('rot'),want=land?'landscape':'portrait';
 if(r.classList.contains('show')!=need)r.classList.toggle('show',need);
 if(r.dataset.want!=want){r.dataset.want=want;$('rotT').innerHTML=want=='landscape'?'<b>Turn your phone sideways</b>to play (landscape)':'<b>Turn your phone upright</b>for the menus (portrait)';}
 if(need&&play&&!G.paused){G.paused=true;rotPaused=true;$('pz').hidden=true;releaseAll();}
 else if(!need&&rotPaused){rotPaused=false;if(G.paused&&playing())pause(false);}}
new ResizeObserver(resize).observe($('box'));addEventListener('resize',()=>{resize();if(kb.classList.contains('on'))buildKb();});

