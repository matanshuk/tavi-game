// 00-boot.js (shared): Shared setup: the image and UI tables from the core bundle, the bundle list, loadScript, the canvases and the layout sizes.
// Shared-name rules: one name defined in one file; function declarations hoist, but a const or let used by code that runs at load must come from the same or an earlier file;
// every file ends with a complete statement; no separate script tags, no modules, no strict mode (build.py joins all files into one script block).
const IMG={...TAVI.IMG},META=TAVI.META,UIK=TAVI.UI;
const BUNDLES=/*BUNDLES*/;// later scripts: practice worlds, bosses and streak buddy (late), then the piano samples (piano; Salamander Grand Piano V3 by Alexander Holm, CC BY 3.0)
const loadScript=src=>new Promise(res=>{const s=document.createElement('script');s.src=src;s.onload=()=>res(true);s.onerror=()=>res(false);document.head.append(s);});
const $=id=>document.getElementById(id);
const cw=$('cw'),ch=$('ch'),h=ch.getContext('2d');let g=cw.getContext('2d');
g.imageSmoothingEnabled=false;
const W=640,H=360,GY=294,FY=GY+12,TX=170;
// The play area is always W x H (640x360, hero at TX). On other screen shapes the canvas is bigger and the world is drawn further out:
// LW x LH is the whole canvas, (OX,OY) is where the play area sits in it, VX0..VX1 / VY0..VY1 is the visible range in play-area coordinates.
let LW=W,LH=H,OX=0,OY=0,VX0=0,VX1=W,VY0=0,VY1=H,STARS=[];
const tileX0=(off,w)=>-off+Math.floor((VX0+off)/w)*w;// first tile start (<= VX0) of a tiled layer scrolled by off
const PX='"Press Start 2P",monospace';
