"""De brief waaruit het bootje gevouwen is: papier met inkt, als textuur voor Blender."""
import random, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
W=2048; random.seed(4)
im=Image.new('RGB',(W,W),(243,232,208)); d=ImageDraw.Draw(im)
font=ImageFont.truetype('/System/Library/Fonts/Supplemental/Bradley Hand Bold.ttf',92)
regels=['Lieve Nunki,','ik weet niet of dit aankomt.','Het is hier donker en','het water is bijna stil.','Ik heb een lichtje meegestuurd,','dan kun je het lezen.','Je staat zo laag boven zee','dat ik dacht: misschien','is het niet ver.','']
y=20;i=0
while y<W:
    d.line([(0,y+104),(W,y+104)],fill=(196,206,214),width=3)
    x=70+random.randint(-14,14)
    for ch in regels[i%len(regels)]:
        d.text((x,y+random.uniform(-3,3)),ch,font=font,fill=(28,38,84)); x+=d.textlength(ch,font=font)+random.uniform(-1,2)
    y+=122;i+=1
im.filter(ImageFilter.GaussianBlur(.8)).save(sys.argv[1])
