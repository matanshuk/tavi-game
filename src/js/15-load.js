// 15-load.js (audio/input): Image loading (the core and late bundles), the option store (opt, saveOpt) and the ready promises.
// ---------- images ----------
const im={},grey={},white={};let allLoaded=false;
function mk(w,hh){const c=document.createElement('canvas');c.width=w;c.height=hh;return c;}
function toGrey(img){const c=mk(img.width,img.height),x=c.getContext('2d');x.drawImage(img,0,0);const d=x.getImageData(0,0,c.width,c.height),a=d.data;for(let i=0;i<a.length;i+=4){const l=a[i]*.3+a[i+1]*.59+a[i+2]*.11,v=l*.78+30;a[i]=v;a[i+1]=v;a[i+2]=v*1.05;}x.putImageData(d,0,0);return c;}
function toWhite(img){const c=mk(img.width,img.height),x=c.getContext('2d');x.drawImage(img,0,0);x.globalCompositeOperation='source-in';x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);return c;}
const GREY=/^(sky|hills|ground|tree|bush)/;
const loadImgs=names=>Promise.all(names.filter(n=>!/^s\d/.test(n)).map(n=>new Promise(res=>{const i=new Image();i.onload=()=>{im[n]=i;try{if(GREY.test(n))grey[n]=toGrey(i);}catch(e){}res();};i.onerror=()=>{console.warn('image failed',n);res();};i.src=IMG[n];})));
// Two stages: coreReady (menu and first world, what the loading screen waits for), then ready = everything (started once the menu shows, or by begin()).
let coreLoaded=false,lateStarted=false,readyRes;
const coreReady=loadImgs(Object.keys(IMG)).then(()=>{coreLoaded=true;});
const ready=new Promise(r=>{readyRes=r;});
let pianoJs=null;const loadPianoJs=()=>pianoJs||(pianoJs=loadScript(BUNDLES.piano));
function loadLate(){if(lateStarted)return;lateStarted=true;coreReady.then(()=>loadScript(BUNDLES.late)).then(()=>{Object.assign(IMG,window.TAVI_LATE||{});return loadImgs(Object.keys(window.TAVI_LATE||{}));}).then(()=>{allLoaded=true;readyRes();loadPianoJs();});}
function wht(n){return white[n]||(white[n]=toWhite(im[n]));}

// ---------- settings ----------
let opt={input:'mic',hints:true,tier:1,bpm:0,mute:false,onb:false,musicVol:.45};try{Object.assign(opt,JSON.parse(localStorage.getItem('tavi-ch1')||'{}'));}catch(e){}
opt.bpm=0;// B-1133: the Story tempo slider is gone, so an old manual tempo no longer applies
document.documentElement.classList.toggle('big',!!opt.big);// B-1128: Settings > Text size: Large moves every text one step up the type scale (style.css)
if(opt.input=='auto')opt.input='mic';// B-1060: the Auto choice is gone; MIDI is picked by itself when a keyboard connects
const saveOpt=()=>{try{localStorage.setItem('tavi-ch1',JSON.stringify(opt));}catch(e){}};
