"""De getekende texturen: het briefvel (papier, inkt, schrijftijd), het bootjespapier en de gloed van Nunki."""
import os, random, json, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
C=os.path.abspath(os.path.join(os.path.dirname(__file__),'../../.cache/lieve-nunki'))+'/'
F=ImageFont.truetype('/System/Library/Fonts/Supplemental/Bradley Hand Bold.ttf',104)
PAP=(243,232,208); INK=(28,38,84)
BRIEF=['Lieve Nunki,','ik weet niet of dit aankomt.','Het is hier donker en','het water is bijna stil.','Ik heb een lichtje','meegestuurd, dan kun je','het lezen.']
def schrijf(d,x,y,regel,fill,font=F):
    for ch in regel:
        d.text((x,y+random.uniform(-3,3)),ch,font=font,fill=fill); x+=d.textlength(ch,font=font)+random.uniform(-1,2)
    return x
random.seed(4)
W,H=1448,2048; Y0,P,X0=300,190,130
vel=Image.new('RGB',(W,H),PAP); d=ImageDraw.Draw(vel)
for k in range(9): d.line([(0,Y0+112+P*k),(W,Y0+112+P*k)],fill=(190,202,212),width=3)
inkt=Image.new('L',(W,H),0); di=ImageDraw.Draw(inkt); tijd=np.zeros((H,W)); eind=[]
for k,r in enumerate(BRIEF):
    x1=schrijf(di,X0,Y0+P*k,r,255); eind.append(x1)
    fr=np.clip((np.arange(W)-X0)/(x1-X0),0,1)*.98
    tijd[Y0+P*k-30:Y0+P*k+P-30,:]=(k+fr)/len(BRIEF)
tijd[Y0+P*len(BRIEF)-30:]=1
vel.save(C+'vel.png'); inkt.filter(ImageFilter.GaussianBlur(.8)).save(C+'inkt.png')
Image.fromarray((tijd*65535).astype(np.uint16)).save(C+'tijd.png')
json.dump(dict(W=W,H=H,Y0=Y0,P=P,X0=X0,eind=eind,n=len(BRIEF)),open(C+'vel.json','w'))
# het bootje: dezelfde brief, vaker, zodat elke vouw tekst draagt
random.seed(4); im=Image.new('RGB',(2048,2048),PAP); d=ImageDraw.Draw(im); f=ImageFont.truetype(F.path,92)
r=['Lieve Nunki,','ik weet niet of dit aankomt.','Het is hier donker en','het water is bijna stil.','Ik heb een lichtje meegestuurd,','dan kun je het lezen.','Je staat zo laag boven zee','dat ik dacht: misschien','is het niet ver.','']
y=20;i=0
while y<2048:
    d.line([(0,y+104),(2048,y+104)],fill=(196,206,214),width=3); schrijf(d,70+random.randint(-14,14),y,r[i%len(r)],INK,f); y+=122;i+=1
im.filter(ImageFilter.GaussianBlur(.8)).save(C+'brief.png')
# gloed: kern, halo en zes fijne stralen
n=1024; g=np.linspace(-1,1,n); X,Y=np.meshgrid(g,g); q=np.hypot(X,Y)
v=.9*np.exp(-(q/.022)**2)+.20*np.exp(-q/.055)+.022*np.exp(-q/.2)
for a,l in ((90,.62),(0,.5),(45,.28),(135,.28)):
    c,s=math.cos(math.radians(a)),math.sin(math.radians(a)); u=X*c+Y*s; w=-X*s+Y*c
    v+=.55*l*np.exp(-(w/.0045)**2)*np.exp(-abs(u)/(.22*l))
v*=np.clip((1-q)/.4,0,1); Image.fromarray((np.clip(v,0,1)*65535).astype(np.uint16)).save(C+'gloed.png')
