// 75-story.js (story/data): Story text, portraits and the story player.
// ---------- story ----------
const seqTxt=()=>G.run.seq.join('  ');
const S1=[['s1','Narrator','Every night, the boy played the same chord.'],['s1','Narrator','Tonight, the piano played back.'],['s1b','Kid','W-what is happening?!'],
 ['s2','Kid','Hello? Why is everything so... quiet?'],['s2','Narrator','The Major Meadow had lost its color. And its song.'],
 ['s3','Narrator','A white baton was in his hand. He pointed it at a wilted flower, and played.'],['s3','Kid','Whoa. The music brings the color back!'],['s3','','Play the chord on each sign. Flowers bloom, rocks melt into music, imps get blasted.']];
const S4=[['s4','Narrator','Out of the cracks crawled the Noise Imps. They eat color.'],['s4','Kid','They hate harmony? Then let us give them some.']];
const S5=[['s5','Metronome','TICK. TOCK. TOO. SLOW. EVERY-THING. OFF. BEAT.'],['s5','Kid','He is not evil... he is just broken. I can fix him!'],['s5','',()=>'Defend 3 times. Then his core opens: play '+seqTxt()+' right on the beat. PERFECT hits count double.']];
const END=[['s6','Metronome','Tick... tock... Thank you, little conductor. The beat is back.'],['s6','Narrator','Color poured over the hills, and the meadow sang again.'],
 ['s7','Metronome','But the Noise went east, into the Minor Forest.'],['s7','Metronome','Someone there is waiting for you.'],['s7','Narrator','Chapter 1 complete.']];
const F_INTRO=[['f1','Narrator','East of the meadow, the rain never stopped.'],['f1','Narrator','The Minor Forest was not grey. It was dark, and every tree was weeping notes.'],['f1','Kid','It is so sad here... but it is kind of beautiful too.'],
 ['f2','Narrator','A shadow giggled in the branches.'],['f2','Dimi','Hee hee! Looking for the cello player? The key to his cage is MINE now!'],['f2','Dimi','Static promised me quiet. No more music. Bye-bye!'],['f2','Kid','Hey! Come back!'],
 ['f3','Narrator','The boy lifted his baton and played a minor chord. Soft moonlight answered.'],['f3','',()=>'Minor chords light the forest: '+G.chap.learn[tdx(G.tier)]+'. Play the chord on each sign, and the rain turns into glowing notes.']];
const F_CAGE=[['f4','Narrator','In a cage of noise thorns sat a small creature with a cello.'],['f4','Mino','Oh. A visitor. Sorry... I only know sad songs.'],['f4','Kid','Sad songs are still songs. You play, and I will answer.'],['f4','',()=>'Mino plays a chord. Answer with the same chord to break a thorn: '+G.chap.cage[tdx(G.tier)].join(', ')+'.']];
const F_JOIN=[['f5','Mino','You... answered me. Nobody ever answers.'],['f5','Mino','I am Mino. Minor chords are my thing. Leave them to me!'],['f5','','Mino joins the orchestra! Every minor chord now calls his rain wave.']];
const F_BOSS=[['f6','Narrator','At the heart of the forest stood the Echo Willow.'],['f6','Willow','...alone... alone... I only hear myself... myself...'],['f6','Mino','She repeats everything, too late. She has not heard anyone in years.'],['f6','',()=>'Defend 3 times. Then she sings a phrase: '+seqTxt()+'. Echo it back on the beat.']];
const F_END=[['f7','Willow','I... heard you. Not my echo. You.'],['f7','Narrator','The rain kept falling. But now every drop glowed like a little note.'],['f7','Mino','Static is dragging everyone up to the volcano. And that shadow went toward the peaks.'],['f7','Kid','Then we go to the peaks. Together.'],['f7','Narrator','Chapter 2 complete.']];
const P_INTRO=[['p1','Narrator','Above the clouds, mountains floated in the air. Nothing here touched the ground.'],['p1','Kid','Mino, where is the path?'],['p1','Mino','There is no path. Everything here is... waiting.'],
 ['p2','Narrator','On two peaks, a red magnet and a blue magnet looked at each other across the gap.'],['p2','Red','Blue! I can\'t reach you!'],['p2','Blue','Red! Static pulled us apart, and the bridge fell!'],
 ['p2','',()=>'A sus chord lifts the stones and holds them in the air. The next chord resolves it and sets them down. '+(G.tier==1?'Csus4 wants C, Dsus2 wants Dm.':'Csus4 wants C, Gsus4 wants G.')]];
const P_BRIDGE=[['p3','Narrator','Stone by stone, the bridge came back. The magnets flew into each other.'],['p3','Magnets','TOGETHER AGAIN!'],['p3','Blue','Every sus is a little goodbye, and every resolution is a hug.'],['p3','Red','Call us when you need us!'],['p3','','The magnets join! On a sus chord the red one flies down to hold the attack. Resolve it for a double hit.']];
const P_BOSS=[['p4','Narrator','At the very top hung a giant bell, chained above nothing.'],['p4','Bell','BONNNG... I hang... I wait... I never... land...'],['p4','Kid','A bell that never lands. That sounds like a sus chord to me.'],['p4','',()=>'Defend 3 times. Then lift and drop him on the beat: '+seqTxt()+'.']];
const P_END=[['p5','Bell','I... landed. I rang all the way through. What a sound!'],['p5','Narrator','The fog rolled away, and the peaks shone pink and gold.'],['p6','Narrator','Far below, in the shadow of the clouds, someone was watching.'],['p6','Dimi','Hee... they fixed the bell too. Static will not like this. Not one bit.'],['p6','Narrator','Chapter 3 complete. Chapter 4, the Sevenths City, is coming soon.']];
const ST={
 1:{intro:S1,after:{0:nx=>story(S4,nx)},preboss:S5,end:END,meter:'COLOR',lose:'The meadow is waiting.',bossLose:'The metronome is still ticking wrong. Try the fight again.',healed:'The beat is back!',
  banner:[()=>['Stage 1 of 3',G.tutor?'Take your time: play the chord on the sign':'Play the chord on the sign'],['Stage 2 of 3','Noise Imps! Show them some harmony'],['Stage 3 of 3','Feel the beat: signs land on it']]},
 2:{intro:F_INTRO,after:{0:nx=>story(F_CAGE,()=>startCage(()=>{G.party=['min'];story(F_JOIN,nx);}))},preboss:F_BOSS,end:F_END,meter:'MOONLIGHT',lose:'The forest is still dark.',bossLose:'The willow still only hears herself. Try again.',healed:'She can hear you!',
  banner:[['Stage 1 of 3','Light the forest with minor chords'],['Stage 2 of 3','Mino is with you: minor chords call his rain wave'],['Stage 3 of 3','Minor and major together, on the beat']]},
 3:{intro:P_INTRO,after:{0:nx=>story(P_BRIDGE,()=>{G.help.mag=true;nx();})},preboss:P_BOSS,end:P_END,meter:'CLEAR SKY',lose:'The fog is still thick.',bossLose:'The bell is still hanging in the fog. Try again.',healed:'The bell has landed!',
  banner:[['Stage 1 of 3','A sus chord lifts the stones. Resolve it to land them'],['Stage 2 of 3','The magnets help: resolve the sus for a double hit'],['Stage 3 of 3','Sus and resolve, on the beat']]},
};
const WHO={Narrator:'',Kid:'The kid',Willow:'Echo Willow',Bell:'Giant Bell',Red:'Red magnet',Blue:'Blue magnet'};
const POR={Kid:'h_idle',Metronome:'b_idle',Red:'mag_r',Blue:'mag_b',Mino:'min_idle'},porCache={};
function portrait(who){const c=$('sPor'),n=POR[who],I=n&&im[n],m=n&&META[n];if(!I||!m||!I.complete){c.hidden=true;return;}c.hidden=false;const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.clearRect(0,0,64,64);
 let bb=porCache[n];if(!bb){const t=document.createElement('canvas');t.width=m.fw;t.height=m.fh;const tx=t.getContext('2d');tx.drawImage(I,0,0,m.fw,m.fh,0,0,m.fw,m.fh);const d=tx.getImageData(0,0,m.fw,m.fh).data;let x0=m.fw,y0=m.fh,x1=0,y1=0;for(let y=0;y<m.fh;y++)for(let xx=0;xx<m.fw;xx++)if(d[(y*m.fw+xx)*4+3]>40){x0=Math.min(x0,xx);x1=Math.max(x1,xx);y0=Math.min(y0,y);y1=Math.max(y1,y);}bb=porCache[n]=[x0,y0,x1-x0+1,y1-y0+1];}
 const [bx,by,bw,bh]=bb,head=n=='h_idle'||n=='min_idle'?Math.min(bh,Math.round(bw*1.05)):bh,sz=Math.max(bw,head),cx=bx+bw/2;
 const F=UIIMG.portrait_frame;if(F&&F.complete)x.drawImage(F,0,0);else{x.fillStyle='#2a1838';x.fillRect(14,14,36,36);}x.drawImage(I,Math.round(cx-sz/2),by,sz,sz,14,14,36,36);}
let SQ=[],SD=null,cur=null,typ=0,shown=0,lastImg='',tpause=0;
function story(list,done){SQ=list.map(s=>[s[0],s[1],typeof s[2]=='function'?s[2]():s[2]]);SD=done;G.state='story';$('btns').hidden=true;$('story').hidden=false;nextSlide();}
function nextSlide(){const s=SQ.shift();if(!s){$('story').hidden=true;const d=SD;SD=null;cur=null;d&&d();return;}cur=s;
 if(s[0]!=lastImg){const el=$('sImg');el.style.opacity=0;const src=storySrc(s[0]);setTimeout(()=>{el.src=src;el.style.opacity=1;},lastImg?200:0);lastImg=s[0];}
 $('sWho').textContent=s[1] in WHO?WHO[s[1]]:s[1];portrait(s[1]);$('sTxt').textContent='';typ=0;shown=0;$('sTip').hidden=true;}
function storyTick(dt){if(!cur||$('story').hidden)return;const s=cur[2];if(shown>=s.length){$('sTip').hidden=false;return;}if(tpause>0){tpause-=dt;return;}typ+=dt*38;const n=Math.min(s.length,Math.floor(typ));if(n>shown){for(let i=shown;i<n;i++)if(i%2==0&&s[i]!=' ')blip(cur[1],i);shown=n;$('sTxt').textContent=s.slice(0,n);const ch=s[n-1];if(n<s.length&&/[.!?]/.test(ch)&&!/[.!?]/.test(s[n]||'')){tpause=.32;typ=n;}else if(ch==','){tpause=.14;typ=n;}}}
function storyTap(){if(!cur)return;if(shown<cur[2].length){shown=cur[2].length;typ=shown;$('sTxt').textContent=cur[2];$('sTip').hidden=false;}else nextSlide();}
$('sCap').onclick=storyTap;$('sImg').onclick=storyTap;$('sSkip').onclick=()=>{SQ=[];nextSlide();};
{let lt=performance.now();const loop=ts=>{storyTick(Math.min(.05,(ts-lt)/1000));lt=ts;requestAnimationFrame(loop);};requestAnimationFrame(loop);}

