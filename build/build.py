import base64,io,json,os,glob,sys,shutil,subprocess
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AS=os.path.join(ROOT,'assets')
from PIL import Image
A=AS+'/aa';F=AS+'/fx2';NW=AS+'/nw'
IMG={};META={}
def put(name,im,q=None):
    b=io.BytesIO()
    if q: im.convert('RGB').save(b,'WEBP',quality=q,method=6)
    else: im.save(b,'WEBP',lossless=True,method=6)
    IMG[name]='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
def strip(name,path,n=None,drop=()):
    im=Image.open(path).convert('RGBA')
    if n is None:
        d=os.path.join(os.path.dirname(path),os.path.basename(path).replace('_strip.png',''))
        n=len(glob.glob(d+'/*.png')) if os.path.isdir(d) else im.width//im.height
    fw=im.width//n;fh=im.height
    keep=[i for i in range(n) if i not in drop]
    out=Image.new('RGBA',(fw*len(keep),fh))
    for j,i in enumerate(keep): out.paste(im.crop((i*fw,0,i*fw+fw,fh)),(j*fw,0))
    bb=out.getbbox() or (0,0,fw,fh)
    put(name,out);META[name]={'fw':fw,'fh':fh,'n':len(keep),'by':bb[3],'ty':bb[1],'lx':bb[0],'rx':bb[2]}
def single(name,path,crop=None):
    im=Image.open(path).convert('RGBA')
    if crop: im=im.crop(crop)
    bb=im.getbbox() or (0,0,im.width,im.height)
    put(name,im);META[name]={'fw':im.width,'fh':im.height,'n':1,'by':bb[3],'ty':bb[1],'lx':bb[0],'rx':bb[2]}
def fxsheet(name,base):
    d=json.load(open(base+'.json'));im=Image.open(base+'.png').convert('RGBA')
    fr=[f['frame'] for f in d['frames']];fw,fh=fr[0]['w'],fr[0]['h']
    out=Image.new('RGBA',(fw*len(fr),fh))
    for j,f in enumerate(fr): out.paste(im.crop((f['x'],f['y'],f['x']+fw,f['y']+fh)),(j*fw,0))
    put(name,out);META[name]={'fw':fw,'fh':fh,'n':len(fr)}
h=A+'/hero/'
strip('h_idle',h+'idle_strip.png',4);strip('h_run',h+'run_strip.png',8);strip('h_jump',h+'jump_strip.png',8,drop=(5,))
strip('h_attack',h+'attack_strip.png',8);strip('h_victory',h+'victory_strip.png',8);strip('h_hurt',F+'/4_hero_hurt/hurt_strip.png',6)
strip('imp_walk',A+'/3a_noise_imp/walk_strip.png',8);strip('imp_attack',A+'/3a_noise_imp/attack_strip.png',8);strip('imp_death',A+'/3a_noise_imp/death_strip.png',8)
b=A+'/4a_boss_metronome/'
strip('b_idle',b+'idle_strip.png',6);strip('b_swing',b+'swing_attack_strip.png',8);strip('b_core',b+'core_open_strip.png',8);strip('b_defeat',b+'defeat_strip.png',8)
strip('b_hit',F+'/5_6_boss/hit_strip.png',6);strip('b_warn',F+'/5_6_boss/warning_strip.png',8);strip('b_spit',F+'/5_6_boss/spit_notes_strip.png',8)
PL=AS+'/pl'
T2=PL+'/boss_tree/'
for k,f,n in [('wt_idle','idle',6),('wt_warn','warning',7),('wt_slam','root_slam',9),('wt_throw','throw_notes',9),('wt_hit','hit',5),('wt_defeat','defeat',9)]: strip(k,T2+f+'.png',n)
SB=PL+'/streak_buddy/'
for k,f,n in [('sb1','stage1_float',6),('sb2','stage2_float',6),('sb3','stage3_float',6),('sb4','stage4_float',6),('sb_hatch','hatch',9),('sb2_happy','happy',7),('sb2_sad','sad',5),('sb2_freeze','freeze',7),('sb_out','go_out',6),
 ('sb1_happy','stage1_happy',7),('sb1_sad','stage1_sad',5),('sb1_freeze','stage1_freeze',7),('sb3_happy','stage3_happy',7),('sb3_sad','stage3_sad',5),('sb3_freeze','stage3_freeze',7),('sb4_happy','stage4_happy',7),('sb4_sad','stage4_sad',5),('sb4_freeze','stage3_freeze',7)]: strip(k,SB+f+'.png',n)
# round 12: PixelLab animations (assets/pl/anim): the buddy walking and celebrating (4 stages), the hero losing and listening, the reward chest
AN=PL+'/anim/'
strip('sb1_walk',AN+'buddy_stage1_walk.png',8);strip('sb1_cele',AN+'buddy_stage1_celebrate.png',8)
strip('sb2_walk',AN+'buddy_stage2_walk.png',8);strip('sb2_cele',AN+'buddy_stage2_celebrate.png',8)
strip('sb3_walk',AN+'buddy_stage3_walk.png',8);strip('sb3_cele',AN+'buddy_stage3_celebrate.png',8)
strip('sb4_walk',AN+'buddy_stage4_walk.png',8);strip('sb4_cele',AN+'buddy_stage4_celebrate.png',8)
strip('h_lose',AN+'hero_lose.png',8);strip('h_listen',AN+'hero_listen.png',6);strip('h_listen0',AN+'hero_listen_start.png',3);strip('chest',AN+'chest_open.png',8)
BF=PL+'/boss_fx/'
strip('bf_crack',BF+'metronome_crack.png',9);strip('wt_sing',BF+'tree_sing.png',9);strip('bell_ring',BF+'bell_ring.png',9);single('bell_base',BF+'bell_base.png')
# B-1014: PixelLab bosses of chapters 4-7, the Giant Bell's holder and the Willow's and Bell's attacks (assets/pl/bosses2)
B2=PL+'/bosses2/'
for k,f,n in [('jk_idle','jukebox/idle',6),('jk_attack','jukebox/attack',7),('jk_attack2','jukebox/attack2',8),('jk_hit','jukebox/hit',5),('jk_defeat','jukebox/defeat',9),('jk_record','jukebox/proj_record',4),('jk_neon','jukebox/proj_neon7',4),
 ('sd_idle','shadow/idle',6),('sd_claw','shadow/claw_attack',9),('sd_attack2','shadow/attack2',8),('sd_hit','shadow/hit',6),('sd_frozen','shadow/frozen',8),('sd_defeat','shadow/defeat',9),('sd_wisp','shadow/proj_wisp',4),('sd_slash','shadow/fx_claw_slash',8),
 ('pm_idle','prism/idle',8),('pm_attack','prism/attack',9),('pm_attack2','prism/attack2',7),('pm_hit','prism/hit',5),('pm_defeat','prism/defeat',7),('pm_shard','prism/proj_shard',4),('pm_rainbow','prism/fx_rainbow_swipe',8),
 ('st_idle','static/idle',4),('st_atk1','static/attack1_baton_wave',9),('st_atk2','static/attack2_noise_cubes',8),('st_hit','static/hit',5),('st_phase','static/phase_change',9),('st_defeat','static/defeat',9),('st_cube','static/proj_noise_cube',4),('st_glitch','static/fx_glitch_swipe',14),
 ('wt_root','willow_bell_attacks/willow_root_whip',10),('wt_leaf','willow_bell_attacks/willow_leaf_note',4),('bn_ring','willow_bell_attacks/bell_sound_ring',6),('bn_gust','willow_bell_attacks/bell_wind_gust',4)]: strip(k,B2+f+'_strip.png',n)
single('bh_frame',B2+'bell_holder/frame_wide.png');single('bh_chain',B2+'bell_holder/chain_tile.png')
strip('min_run',A+'/2a_minor/run_strip.png',8);strip('min_idle',A+'/2a_minor/idle_strip.png',4);strip('dim_idle',A+'/2e_diminished/idle_strip.png',4);strip('min_atk',A+'/2a_minor/attack_strip.png',8)
strip('dim_run',A+'/2e_diminished/run_strip.png',8);strip('dim_atk',A+'/2e_diminished/attack_strip.png',8)
strip('aug_run',F+'/9_augmented/run_strip.png',8);strip('aug_atk',F+'/9_augmented/attack_strip.png',8)
strip('sev_fly',A+'/2b_helper7/fly_strip.png',6);strip('sev_dive',A+'/2b_helper7/dive_strip.png',8)
strip('mag_hug',A+'/2c_sus_magnets/hug_fly_strip.png',6);strip('mag_sep',F+'/7_magnets/separate_code_strip.png',10);strip('mag_re',A+'/2c_sus_magnets/reunion_strip.png',8);strip('mag_red',A+'/2c_sus_magnets/red_help_strip.png',6);strip('mag_blue',A+'/2c_sus_magnets/blue_sad_strip.png',6)

# the two magnets cut out of the hugging pair, so apart they look exactly like they do together
def maghalves():
    im=Image.open(A+'/2c_sus_magnets/hug_fly/00.png').convert('RGBA');w,h=im.size;px=im.load()
    best=w//2
    for x in range(10,w-10):
        r=sum(1 for y in range(h) if px[x,y][3]>20 and px[x,y][0]>px[x,y][2]+40)
        bl=sum(1 for y in range(h) if px[x,y][3]>20 and px[x,y][2]>px[x,y][0]+40)
        if bl>r and bl>2: best=x;break
    seen=set();comps=[]
    for y in range(h):
        for x in range(w):
            if px[x,y][3]<20 or (x,y) in seen: continue
            st=[(x,y)];seen.add((x,y));c=[]
            while st:
                a,bb=st.pop();c.append((a,bb))
                for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
                    q=(a+dx,bb+dy)
                    if 0<=q[0]<w and 0<=q[1]<h and q not in seen and px[q][3]>=20: seen.add(q);st.append(q)
            comps.append(c)
    comps.sort(key=len,reverse=True);body=set(comps[0])
    for c in comps[1:]:
        if len(c)>40: body|=set(c)
    for name,left in (('mag_r',True),('mag_b',False)):
        o=Image.new('RGBA',(w,h));op=o.load()
        for (x,y) in body:
            if (x<best)==left: op[x,y]=px[x,y]
            if (x<best)==left and x in (best-1,best): op[x,y]=(20,14,24,255)
        o=o.crop(o.getbbox())
        put(name,o);META[name]={'fw':o.width,'fh':o.height,'n':1,'by':o.height,'ty':0,'lx':0,'rx':o.width}
maghalves()
w=A+'/5_world/'
single('sky',w+'5a_sky_tileable.png');single('hills',w+'5b_mid_hills_tileable.png',(0,0,720,286))
sys.path.insert(0,os.path.join(ROOT,'build'))
single('ground',F+'/1_ground/ground_strip.png')# B-1080: redrawn from the original strip's own pixels with the black keys in groups of 2 and 3 (was fixkeys(), which left the old 2-2-2 key tops showing)
for k,p in [('tree1','tree_1'),('tree2','tree_2'),('bush1','bush_1'),('bush2','bush_2')]: single(k,w+'props/'+p+'.png')
for k in 'abcd': single('fl_'+k,glob.glob(F+'/2_flower_stages/flower_%s_*.png'%k)[0])
single('gtree1',NW+'/gtree1.png');single('gtree2',NW+'/gtree2.png');single('grass',NW+'/grass.png');strip('b_healed',NW+'/healed_strip.png',8)
single('rock1',F+'/3_boulders/boulder_large.png');single('rock2',F+'/3_boulders/boulder_small.png')
single('sign',A+'/6_ui/plank_sign.png',(34,6,118,42));single('heart',A+'/6_ui/heart_full.png');single('heart0',A+'/6_ui/heart_empty.png');single('panel',A+'/6_ui/panel_parchment.png')
for k in ['7a_grand_conduct_wave','7b_heavy_hit','7c_landing_dust','7d_color_burst','7e_perfect_ring','7f_minor_rain_wave','7g_dim_shadow_claws','7h_aug_spiral_beam','7i_seven_boost_ring','7j_magnets_reunion','7k_boss_pendulum_smear']:
    fxsheet('x'+k[:2],A+'/7_effects/'+k)
fxsheet('ffly',A+'/5_world/ambient/firefly')
# PixelLab practice worlds and UI kit (assets/pl)
PL=AS+'/pl'
for wn in ['pop','blues','jazz','city','swamp','volcano','isles']:
    for L in ['sky','far','mid']: single('w_%s_%s'%(wn,L),'%s/worlds/%s/%s.png'%(PL,wn,L))
    for f in sorted(glob.glob('%s/worlds/%s/prop_*.png'%(PL,wn))): single('wp_%s_%s'%(wn,os.path.basename(f)[5:-4]),f)
# B-1041: the crystal isles' own ground strip (piano keys between crystal rubble) and one bridge plank (cut into pieces in code)
single('w_isles_ground',PL+'/worlds/isles/ground.png');single('w_isles_bridge',PL+'/worlds/isles/bridge.png')

# remix worlds: mix skies, layers and props of pop/blues/jazz with a colour grade per world (no PixelLab)
from PIL import ImageEnhance
def grade(im,tint,amt,bright=1.0,sat=1.0):
    im=im.convert('RGBA');a=im.getchannel('A');rgb=im.convert('RGB')
    if sat!=1.0: rgb=ImageEnhance.Color(rgb).enhance(sat)
    if bright!=1.0: rgb=ImageEnhance.Brightness(rgb).enhance(bright)
    t=Image.new('RGB',rgb.size,tint)
    from PIL import ImageChops
    m=ImageChops.multiply(rgb,t);scr=ImageChops.screen(rgb,t);mix=Image.blend(m,scr,0.5)
    rgb=Image.blend(rgb,mix,amt);rgb.putalpha(a);return rgb
REMIX={
 'bayou_dawn':dict(sky='pop',far='blues',mid='blues',props=[('blues','*'),('pop','balloons')],fg='blues',tint=(255,170,205),amt=.35,bright=1.12,sat=1.0),
 'rooftop_sunset':dict(sky='blues',far='jazz',mid='jazz',props=[('jazz','*')],fg='jazz',tint=(255,165,90),amt=.4,bright=1.15,sat=1.05),
 'festival_midnight':dict(sky='jazz',far='pop',mid='pop',props=[('pop','*')],fg='pop',tint=(90,130,255),amt=.4,bright=.92,sat=.9),
 'city_bayou':dict(sky='blues',far='jazz',mid='blues',props=[('blues','*'),('jazz','street_lamp')],fg='blues',tint=(70,210,185),amt=.42,bright=1.0,sat=.95),
 'ember_rooftops':dict(sky='pop',far='pop',mid='jazz',props=[('jazz','*')],fg='jazz',tint=(255,70,45),amt=.45,bright=.86,sat=1.1),
 'storm_bayou':dict(sky='jazz',far='blues',mid='blues',props=[('blues','*')],fg='blues',tint=(120,140,130),amt=.5,bright=.72,sat=.45),
}
def putg(name,im,q=None):
    bb=im.getbbox() or (0,0,im.width,im.height)
    put(name,im,q);META[name]={'fw':im.width,'fh':im.height,'n':1,'by':bb[3],'ty':bb[1],'lx':bb[0],'rx':bb[2]}
REMIX_UI={}
for rn,d in REMIX.items():
    g=lambda p:grade(Image.open(p),d['tint'],d['amt'],d['bright'],d['sat'])
    putg('w_%s_sky'%rn,g('%s/worlds/%s/sky.png'%(PL,d['sky'])).convert('RGB').convert('RGBA'),86)
    putg('w_%s_far'%rn,g('%s/worlds/%s/far.png'%(PL,d['far'])))
    putg('w_%s_mid'%rn,g('%s/worlds/%s/mid.png'%(PL,d['mid'])))
    for src,pn in d['props']:
        for f in sorted(glob.glob('%s/worlds/%s/prop_%s.png'%(PL,src,pn))):
            putg('wp_%s_%s'%(rn,os.path.basename(f)[5:-4]),g(f))
    fgp='%s/ui_kit2/fg_%s.png'%(PL,d['fg'])
    if os.path.exists(fgp): REMIX_UI['fg_'+rn]=g(fgp)
    ap='%s/ui_kit2/amb_%s.png'%(PL,d['fg'])
    if os.path.exists(ap): REMIX_UI['amb_'+rn]=Image.open(ap).convert('RGBA')
SMP={}
for f in sorted(glob.glob(AS+'/sal/*.mp3')):
    SMP[os.path.basename(f)[:-4]]='data:audio/mpeg;base64,'+base64.b64encode(open(f,'rb').read()).decode()
UI={}
for f in sorted(glob.glob(PL+'/ui_kit/*.png'))+sorted(glob.glob(PL+'/ui_kit2/*.png')):
    if 'preview' in f: continue
    b2=io.BytesIO();im_=Image.open(f).convert('RGBA')
    if os.path.basename(f).startswith('btn_'):# B-1148: the face of a button sat above the middle of its picture (thick lower edge, three empty rows), so centred text looked low: now the face is the middle
        c_=Image.new('RGBA',(im_.width,30));c_.paste(im_.crop((0,0,im_.width,29)),(0,1));im_=c_
    im_.save(b2,'PNG',optimize=True);UI[os.path.basename(f)[:-4]]='data:image/png;base64,'+base64.b64encode(b2.getvalue()).decode()
for f in sorted(glob.glob(PL+'/map/*.png')):# B-1042: story map art (gates, cloud, ground and road tiles), in the core bundle so the map never shows missing art
    b2=io.BytesIO();Image.open(f).convert('RGBA').save(b2,'PNG',optimize=True);UI['map_'+os.path.basename(f)[:-4]]='data:image/png;base64,'+base64.b64encode(b2.getvalue()).decode()
for k,v in REMIX_UI.items():
    b2=io.BytesIO();v.save(b2,'PNG',optimize=True);UI[k]='data:image/png;base64,'+base64.b64encode(b2.getvalue()).decode()
# Output: index.html (the page, tiny) plus three scripts next to it that the browser fetches in parallel and caches:
#   tavi-core.js   images and UI kit the menu and the first run need (the boot screen waits for this one)
#   tavi-late.js   practice worlds, bosses, streak buddy: loaded right after the menu shows
#   tavi-piano.js  piano samples: loaded after that
# They are plain scripts that set globals (not fetch/ES modules), so the game still opens from file:// in Chrome.
import hashlib
LATE=('w_','wp_','wt_','b_','bf_','bell_','sb','jk_','sd_','pm_','st_','bn_','bh_','h_lose','h_listen','chest')
core={k:v for k,v in IMG.items() if not k.startswith(LATE)};late={k:v for k,v in IMG.items() if k.startswith(LATE)}
OUT={}
def bundle(fn,obj):
    js='window.%s=%s;'%(obj[0],obj[1]);open(os.path.join(ROOT,fn),'w',encoding='utf-8').write(js)
    return fn+'?v='+hashlib.md5(js.encode()).hexdigest()[:8],len(js)
J=lambda d:'{'+','.join('"%s":"%s"'%(k,v) for k,v in d.items())+'}'
core_src,n1=bundle('tavi-core.js',('TAVI','{IMG:%s,META:%s,UI:%s}'%(J(core),json.dumps(META),json.dumps(UI))))
late_src,n2=bundle('tavi-late.js',('TAVI_LATE',J(late)))
smp_src,n3=bundle('tavi-piano.js',('TAVI_SMP',json.dumps(SMP)))
# B-1048: tavi-ai.js, the chord detector, loaded in the background once the menu shows: TensorFlow.js 3.21 (core, converter, wasm and webgl backends; Apache-2.0)
# and Spotify's Basic Pitch model (Apache-2.0), all from assets/ai. The wasm files and the weights are base64 so it also works from file://; the game runs it in a Web Worker.
AI=AS+'/ai/'
_b64=lambda f:base64.b64encode(open(AI+f,'rb').read()).decode()
_bp=json.load(open(AI+'basic-pitch.json'))
ai_src,n4=bundle('tavi-ai.js',('TAVI_AI',json.dumps({'lib':''.join(open(AI+f,encoding='utf-8').read()+'\n' for f in ('tf-core.min.js','tf-converter.min.js','tf-backend-wasm.min.js','tf-backend-webgl.min.js')),
    'wasm':_b64('tfjs-backend-wasm.wasm'),'simd':_b64('tfjs-backend-wasm-simd.wasm'),'topo':_bp['modelTopology'],'specs':_bp['weightsManifest'][0]['weights'],'w':_b64('basic-pitch.bin')},separators=(',',':'))))
# App icon (B-17): the hero's face from his idle sprite on the game's teal, scaled with nearest-neighbour so it stays crisp pixel art.
_f=Image.open(h+'idle_strip.png').convert('RGBA');_f=_f.crop((0,0,_f.width//4,_f.height)).crop((26,14,66,54))
_ic=Image.new('RGBA',(40,40),(31,181,165,255));_ic.alpha_composite(_f)
def _icon(sz):# whole-number scale of the 40x40 art, centred on the same teal (so every pixel stays a clean square)
    k=sz//40;o=Image.new('RGB',(sz,sz),(31,181,165));a=_ic.convert('RGB').resize((40*k,40*k),Image.NEAREST);o.paste(a,((sz-40*k)//2,(sz-40*k)//2));return o
for fn,sz in (('icon-512.png',512),('icon-192.png',192),('apple-touch-icon.png',180)): _icon(sz).save(os.path.join(ROOT,fn),'PNG',optimize=True)
for fn,sz in (('favicon-32.png',32),('favicon-16.png',16)): _ic.convert('RGB').resize((sz,sz),Image.LANCZOS).save(os.path.join(ROOT,fn),'PNG',optimize=True)
json.dump({'name':'Tavi: Piano Chord Adventure','short_name':'Tavi','start_url':'./index.html','scope':'./','display':'standalone','background_color':'#1a1020','theme_color':'#1a1020','icons':[{'src':'icon-192.png','sizes':'192x192','type':'image/png'},{'src':'icon-512.png','sizes':'512x512','type':'image/png','purpose':'any'}]},open(os.path.join(ROOT,'manifest.webmanifest'),'w'),indent=1)
# B-1139: the TAVI logo (the home screen's canvas logo, saved once as a PNG) shown on the loading screen and the first-run welcome; it loads before any bundle
shutil.copyfile(AS+'/logo/logo.png',os.path.join(ROOT,'logo.png'))
# Fonts (B-23): Press Start 2P, Silkscreen and Pixelify Sans (SIL OFL 1.1, from the npm @fontsource packages), self-hosted in fonts/ next to index.html.
FONTS=[('Press Start 2P',400,'press-start-2p-latin-400-normal'),('Silkscreen',400,'silkscreen-latin-400-normal'),('Silkscreen',700,'silkscreen-latin-700-normal'),('Pixelify Sans',600,'pixelify-sans-latin-600-normal'),('Pixelify Sans',700,'pixelify-sans-latin-700-normal')]
os.makedirs(os.path.join(ROOT,'fonts'),exist_ok=True)
ff=[]
for fam,wt,fn in FONTS:
    shutil.copyfile(AS+'/fonts/'+fn+'.woff2',os.path.join(ROOT,'fonts',fn+'.woff2'))
    hv=hashlib.md5(open(AS+'/fonts/'+fn+'.woff2','rb').read()).hexdigest()[:8]
    ff.append('@font-face{font-family:"%s";font-weight:%d;font-style:normal;font-display:swap;src:url(fonts/%s.woff2?v=%s) format("woff2")}'%(fam,wt,fn,hv))
# Version (B-26): round version from package.json plus the short commit at build time (the parent of the commit that carries this build).
_v=json.load(open(os.path.join(ROOT,'package.json')))['version']
try: _c=subprocess.check_output(['git','rev-parse','--short','HEAD'],cwd=ROOT,stderr=subprocess.DEVNULL).decode().strip()
except Exception: _c='local'
VERSION='v%s · %s'%(_v[:-2] if _v.endswith('.0') else _v,_c)   # 'v0.3' for a round, 'v0.3.1' for a fix between rounds
# B-33: src/page.html is the page; the line /*CSS*/ becomes src/style.css and the line /*JS*/ becomes every
# src/js/*.js in file-name order, all inside the page's one script block (so the files share their names).
SRC=os.path.join(ROOT,'src')
def rd(p): return open(p,encoding='utf-8').read()
def join_template():
    t=rd(os.path.join(SRC,'page.html'))
    parts=(('/*CSS*/\n',[os.path.join(SRC,'style.css')]),('/*JS*/\n',sorted(glob.glob(os.path.join(SRC,'js','*.js')))))
    for ph,files in parts:
        assert t.count(ph)==1,'page.html needs exactly one line '+ph.strip()
        bodies=[rd(f) for f in files]
        for f,b in zip(files,bodies): assert b.endswith('\n'),f+' must end with a newline'
        t=t.replace(ph,''.join(bodies))
    return t
t=join_template()
t=t.replace('/*FONTS*/','\n'.join(ff)).replace('/*VERSION*/',VERSION)
t=t.replace('/*CORE*/',core_src).replace('/*BUNDLES*/',json.dumps({'late':late_src,'piano':smp_src,'ai':ai_src}))
open(os.path.join(ROOT,'index.html'),'w',encoding='utf-8').write(t)
print('index.html',len(t)//1024,'KB; core',n1//1024,'KB, late',n2//1024,'KB, piano',n3//1024,'KB, ai',n4//1024,'KB')

# B-1105: the public pages (Paddle's site review): about, terms, refunds, privacy as plain pages next to index.html,
# made from docs/legal/*.md and docs/privacy.md by a small markdown converter (headings, paragraphs, lists, one table kind,
# **bold**, _italic_, `code`, [links]). The "For the team" part of the privacy note stays in the repo only.
import html as _h, re as _re
LEGAL_PAGES=[('about','docs/legal/about.md','About'),('terms','docs/legal/terms.md','Terms'),('refunds','docs/legal/refunds.md','Refunds'),('privacy','docs/privacy.md','Privacy')]
def _inline(s):
    s=_h.escape(s,quote=False)
    s=_re.sub(r'`([^`]+)`',r'<code>\1</code>',s)
    s=_re.sub(r'\*\*(.+?)\*\*',r'<b>\1</b>',s)
    s=_re.sub(r'(?<![\w])_(.+?)_(?![\w])',r'<i>\1</i>',s)
    def lk(m):
        u=m.group(2).strip()
        mm=_re.match(r'^(?:\.\./)*(?:legal/)?(about|terms|refunds|privacy)\.md$',u)
        if mm: u=mm.group(1)+'.html'
        elif not u.startswith('http'): u='https://github.com/matanshuk/tavi-game/blob/main/docs/'+u.replace('../','')
        return '<a href="%s">%s</a>'%(u,m.group(1))
    return _re.sub(r'\[([^\]]+)\]\(([^)]+)\)',lk,s)
def md_html(md):
    out=[];lines=md.split('\n');i=0
    while i<len(lines):
        l=lines[i]
        if not l.strip(): i+=1;continue
        m=_re.match(r'^(#{1,3}) (.*)',l)
        if m: out.append('<h%d>%s</h%d>'%(len(m.group(1)),_inline(m.group(2)),len(m.group(1))));i+=1;continue
        if l.startswith('|'):
            rows=[]
            while i<len(lines) and lines[i].startswith('|'):
                rows.append([c.strip() for c in lines[i].strip().strip('|').split('|')]);i+=1
            head,body=rows[0],[r for r in rows[2:]]
            out.append('<div class="tw"><table><thead><tr>'+''.join('<th>%s</th>'%_inline(c) for c in head)+'</tr></thead><tbody>'+''.join('<tr>'+''.join('<td>%s</td>'%_inline(c) for c in r)+'</tr>' for r in body)+'</tbody></table></div>');continue
        if l.startswith('- '):
            its=[]
            while i<len(lines) and lines[i].startswith('- '): its.append(lines[i][2:]);i+=1
            out.append('<ul>'+''.join('<li>%s</li>'%_inline(x) for x in its)+'</ul>');continue
        para=[]
        while i<len(lines) and lines[i].strip() and not lines[i].startswith(('#','|','- ')): para.append(lines[i]);i+=1
        out.append('<p>%s</p>'%_inline(' '.join(para)))
    return '\n'.join(out)
LEGAL_CSS='''*{box-sizing:border-box}body{margin:0;background:#1a1020;color:#fff4dc;font:16px/1.55 "Pixelify Sans",system-ui,sans-serif}
@font-face{font-family:"Pixelify Sans";font-weight:400 700;src:url(fonts/pixelify-sans-latin-600-normal.woff2) format("woff2");font-display:swap}@font-face{font-family:"Press Start 2P";src:url(fonts/press-start-2p-latin-400-normal.woff2) format("woff2");font-display:swap}
header,main,footer{max-width:720px;margin:0 auto;padding:12px 16px}header{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;border-bottom:4px solid #ffc23d}
header a.play{font:12px/1 "Press Start 2P",monospace;color:#ffc23d;text-decoration:none;margin-right:auto;padding:8px 0}nav{display:flex;flex-wrap:wrap;gap:4px 14px}nav a{color:#fff4dc;padding:6px 0}nav a[aria-current]{color:#ffc23d;text-decoration:none}
h1{font-size:24px;color:#ffc23d;margin:18px 0 8px;line-height:1.2}h2{font-size:18px;color:#1fb5a5;margin:22px 0 4px}p,li{overflow-wrap:anywhere}a{color:#ff9f85}code{background:#2b1a2e;padding:0 4px}
.tw{overflow-x:auto}table{border-collapse:collapse;width:100%;margin:8px 0}th,td{border:2px solid #4a3250;padding:6px 8px;text-align:left;vertical-align:top}th{background:#2b1a2e;color:#ffc23d}
footer{border-top:4px solid #4a3250;margin-top:24px;font-size:14px;opacity:.9}'''
def legal_pages():
    for k,src,title in LEGAL_PAGES:
        md=rd(os.path.join(ROOT,src))
        md=md.split('\n## For the team')[0]
        nav=''.join('<a href="%s.html"%s>%s</a>'%(k2,' aria-current="page"' if k2==k else '',t2) for k2,_,t2 in LEGAL_PAGES)
        page=('<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
         '<title>%s - Tavi</title><meta name="description" content="Tavi, a pixel-art piano chord adventure. %s.">'
         '<link rel="icon" href="favicon-32.png"><style>%s</style></head><body>'
         '<header><a class="play" href="./">&#9654; PLAY TAVI</a><nav>%s</nav></header><main>\n%s\n</main>'
         '<footer>Tavi is made by Matan Shuker, a sole proprietor in Israel. Contact: tavigameofficial@gmail.com</footer></body></html>\n')%(title if k!='about' else 'About',title,LEGAL_CSS,nav,md_html(md))
        open(os.path.join(ROOT,k+'.html'),'w',encoding='utf-8').write(page)
    print('legal pages:',', '.join(k+'.html' for k,_,_ in LEGAL_PAGES))
legal_pages()
