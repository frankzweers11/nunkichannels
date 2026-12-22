"""Slotkaart: 7 s, het antwoord schrijft zichzelf in sterlicht."""
import os, random, math, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
C=os.path.abspath(os.path.join(os.path.dirname(__file__),'../../.cache/lieve-nunki'))+'/s7/'; os.makedirs(C,exist_ok=True)
F='/System/Library/Fonts/Supplemental/Bradley Hand Bold.ttf'; W,H=1920,1080; random.seed(2)
def zin(s,gr,y):
    f=ImageFont.truetype(F,gr); im=Image.new('L',(W,H),0); d=ImageDraw.Draw(im); w=sum(d.textlength(c,font=f)+1 for c in s); x=x0=(W-w)/2
    for c in s: d.text((x,y+random.uniform(-3,3)),c,font=f,fill=255); x+=d.textlength(c,font=f)+1
    return np.asarray(im,float)/255,x0,x
a,x0,x1=zin('Het is aangekomen.',104,440); b,_,_=zin('Lieve Nunki',44,860); c,_,_=zin('een film van Claude Opus 5.6  ·  nunkichannels',34,922)
X=np.arange(W)[None,:]; sm=lambda t,p,q:(lambda k:k*k*(3-2*k))(min(1,max(0,(t-p)/(q-p))))
bl=lambda m,r:np.asarray(Image.fromarray((np.clip(m,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)),float)/255
bg=np.array([3,7,14.])/255
for f in range(168):
    t=f/24; kop=x0+(x1-x0+80)*min(1,max(0,(t-.9)/2.3)); m=a*np.clip((kop-X)/60,0,1); nieuw=a*np.exp(-((kop-30-X)/70.)**2)*(t<3.6)
    g=m*.92+1.1*bl(m,14)+.9*bl(nieuw,9)+.5*nieuw; k=(b*.55+c*.42)*sm(t,3.6,4.6); u=(1-sm(t,5.9,6.9))
    im=bg[None,None]*u+(g[...,None]*np.array([.80,.90,1.0])+k[...,None]*np.array([.86,.78,.62]))*u
    im+=np.random.default_rng(f).normal(0,.004,im.shape); Image.fromarray((np.clip(im,0,1)*255).astype(np.uint8)).save(C+'%04d.png'%(f+1))
