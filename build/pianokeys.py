from PIL import Image
def fixkeys(src):
    """Redraw the key band of the ground strip as a real keyboard: 2 octaves, black keys in groups of 2 then 3."""
    im=src.convert('RGBA');W0,H=im.size;KW=15;NW=14;W=KW*NW
    base=im.resize((W,H),Image.NEAREST)
    out=base.copy();px=out.load();bp=base.load()
    top,bot=33,55
    OUT=(26,22,24,255);WH=(244,242,236,255);WS=(214,212,205,255);WD=(176,172,164,255)
    for y in range(top,bot+1):
        for x in range(W): px[x,y]=(0,0,0,0)
    for k in range(NW):
        x0=k*KW
        for y in range(top,bot+1):
            for x in range(x0,x0+KW):
                if x==x0 or y==top: c=OUT
                elif y>=bot-1: c=WD
                elif x==x0+KW-1 or y>=bot-4: c=WS
                elif x==x0+1 and y<bot-4: c=(252,251,248,255)
                else: c=WH
                px[x,y]=c
    BW=9;BH=13
    for k in range(NW):
        if k%7 in (0,1,3,4,5):
            cx=(k+1)*KW;x0=cx-BW//2
            for y in range(top,top+BH+1):
                for x in range(x0,x0+BW):
                    if x<0 or x>=W: continue
                    edge=x in (x0,x0+BW-1) or y==top+BH
                    c=(12,10,12,255) if edge else ((70,66,72,255) if (x==x0+2 and y<top+BH-3) else (34,30,36,255))
                    px[x%W,y]=c
    # keep the grass that grew over the bottom of the keys
    for y in range(bot-6,bot+1):
        for x in range(W):
            r,g,b,a=bp[x,y]
            if a>0 and g>r+15 and g>b+15: px[x,y]=(r,g,b,a)
    return out
if __name__=='__main__':
    import sys;im=fixkeys(Image.open(sys.argv[1]));im.save(sys.argv[2]);im.resize((im.width*4,im.height*4),Image.NEAREST).save(sys.argv[2].replace('.png','_x4.png'))
