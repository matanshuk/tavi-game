# Redraws the digits and the Z of Pixelify Sans in assets/fonts (its own 2 reads as an S, its 5 and 7 as odd letters). Run once by hand after taking the font from npm:
#   pip install fonttools brotli skia-pathops && python build/fix-digits.py
# The font is under the SIL OFL with no reserved name, so a changed copy may keep it. Its glyphs are 5 x 7 fat pixels: each pixel is wider than the step between two.
import os
import pathops
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
DIR=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets','fonts')
G={'0':'.XXX. X...X X...X X...X X...X X...X .XXX.','1':'..X.. .XX.. ..X.. ..X.. ..X.. ..X.. .XXX.','2':'.XXX. X...X ....X ...X. ..X.. .X... XXXXX',
 '3':'.XXX. X...X ....X ..XX. ....X X...X .XXX.','4':'...X. ..XX. .X.X. X..X. XXXXX ...X. ...X.','5':'XXXXX X.... XXXX. ....X ....X X...X .XXX.',
 '6':'.XXX. X.... X.... XXXX. X...X X...X .XXX.','7':'XXXXX ....X ...X. ...X. ..X.. ..X.. ..X..','8':'.XXX. X...X X...X .XXX. X...X X...X .XXX.',
 '9':'.XXX. X...X X...X .XXXX ....X ....X .XXX.','Z':'XXXXX ....X ...X. ..X.. .X... X.... XXXXX'}
for wt,right,top in ((600,536,636),(700,542,638)):
    fn=os.path.join(DIR,'pixelify-sans-latin-%d-normal.woff2'%wt);t=TTFont(fn);cm=t.getBestCmap()
    left,low,pw,ph=61,-11,119+(wt-600)//100*10,top-511
    for ch,rows in G.items():
        path=pathops.Path();pen=path.getPen()
        for r,row in enumerate(rows.split()):
            for c,v in enumerate(row):
                if v!='X':continue
                x=round(left+c*(right-left-pw)/4);y=round(low+(6-r)*(top-low-ph)/6)
                pen.moveTo((x,y));pen.lineTo((x,y+ph));pen.lineTo((x+pw,y+ph));pen.lineTo((x+pw,y));pen.closePath()
        path.simplify(fix_winding=True);gp=TTGlyphPen(None);path.draw(gp);t['glyf'][cm[ord(ch)]]=gp.glyph()
        t['hmtx'][cm[ord(ch)]]=(t['hmtx'][cm[ord(ch)]][0],left if rows!=G['1'] else left+round((right-left-pw)/4))
    t.save(fn)
