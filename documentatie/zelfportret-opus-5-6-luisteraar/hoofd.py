"""Boetseert het hoofd van het zelfportret als luisteraar (Opus 5.6) en schrijft de toonkaart.

  python3 -m pip install numpy scipy pillow
  python3 hoofd.py toon.png        # 420 x 420 grijs: 0 = inkt, 0.47 = het blauw van het papier, 1 = wit

Er is geen foto of model gebruikt. Een profiellijn wordt opgeblazen tot een reliëf (Poisson), daarop
komen oogkas, lid, neusvleugel, lippen, kaak, oor en haarslag, en dan valt er licht van linksvoor op.
De uitkomst staat als data-URI in de wand: const TOON in httpdocs/zelfportret-opus-5-6-luisteraar/index.html.
"""
import numpy as np
from scipy.interpolate import splprep, splev
from scipy.ndimage import gaussian_filter as G, distance_transform_edt as edt
from scipy.sparse import diags
from PIL import Image, ImageDraw
import sys
N=720; R=19.0                      # 1 unit = R cm; oorgang = midden
xs=np.linspace(-R,R,N); X,Y=np.meshgrid(xs,-xs)   # Y omhoog
px=2*R/N
def curve(P,close=False,n=1500,s=0):
    P=np.array(P,float)
    if close: P=np.vstack([P,P[0]])
    t,_=splprep(P.T,s=s,per=close,k=3); return np.array(splev(np.linspace(0,1,n),t)).T
def mask(poly):
    S=3; im=Image.new('L',(N*S,N*S)); ImageDraw.Draw(im).polygon([((x+R)/(2*R)*N*S,(R-y)/(2*R)*N*S) for x,y in poly],fill=255)
    return np.asarray(im.resize((N,N),Image.LANCZOS))/255.
def line(poly,w):
    S=3; im=Image.new('L',(N*S,N*S)); ImageDraw.Draw(im).line([((x+R)/(2*R)*N*S,(R-y)/(2*R)*N*S) for x,y in poly],fill=255,width=max(1,int(w/(2*R)*N*S)),joint='curve')
    return np.asarray(im.resize((N,N),Image.LANCZOS))/255.
def blob(x,y,sx,sy,a=0):
    a=np.deg2rad(a); dx,dy=X-x,Y-y; u=dx*np.cos(a)+dy*np.sin(a); v=-dx*np.sin(a)+dy*np.cos(a)
    return np.exp(-(u/sx)**2/2-(v/sy)**2/2)
# --- contour: kijkt naar links -------------------------------------------------
face=[(-8.6,10.2),(-9.6,8.4),(-10.15,6.6),(-10.35,5.0),(-10.25,4.1),(-9.85,3.2),(-9.95,2.4),(-10.6,1.2),(-11.5,0.0),(-12.35,-1.0),(-12.75,-1.6),(-12.6,-2.15),(-11.9,-2.5),(-11.15,-2.75),
 (-11.05,-3.3),(-11.3,-4.0),(-11.72,-4.55),(-11.6,-5.0),(-11.02,-5.3),(-11.35,-5.65),(-11.4,-6.2),(-10.9,-6.75),(-10.5,-7.2),(-10.55,-7.9),(-10.75,-8.7),(-10.4,-9.6),(-9.4,-10.2),(-7.8,-10.35),(-6.0,-10.5),(-4.9,-11.1),(-4.6,-12.4),(-4.7,-14.5),(-5.2,-17),(-6.5,-20)]
back=[(12.5,-21),(9.0,-17.5),(6.9,-14),(6.1,-11),(5.9,-8),(6.6,-5),(8.2,-1.8),(9.3,1.5),(9.5,5),(8.6,8.6),(6.2,11.8),(2.6,13.9),(-1.4,14.4),(-5.0,13.4),(-7.4,11.8)]
sil=np.vstack([curve(face,n=2500),curve([face[-1],(3,-26),back[0]],n=3) if 0 else np.array([[3,-26]]),curve(back,n=1500)])
def rot(P,a,c=(0,0)):
    a=np.deg2rad(a);P=np.asarray(P,float)-c;return np.c_[P[:,0]*np.cos(a)-P[:,1]*np.sin(a),P[:,0]*np.sin(a)+P[:,1]*np.cos(a)]+c
M=mask(sil); inside=M>.5
Mx=mask(np.vstack([sil]))
# --- opgeblazen reliëf (Poisson) ------------------------------------------------
def inflate(m,scale=1,it=0):
    from scipy.sparse.linalg import spsolve
    from scipy.sparse import coo_matrix
    k=2; ms=G(m,1)[::k,::k]>.35; idx=-np.ones(ms.shape,int); idx[ms]=np.arange(ms.sum()); n=ms.sum()
    ii,jj=np.where(ms); r=[np.arange(n)];c=[np.arange(n)];v=[np.full(n,4.)]
    for di,dj in((0,1),(0,-1),(1,0),(-1,0)):
        a=np.clip(ii+di,0,ms.shape[0]-1);b=np.clip(jj+dj,0,ms.shape[1]-1); q=idx[a,b]; ok=q>=0
        r.append(np.arange(n)[ok]);c.append(q[ok]);v.append(np.full(ok.sum(),-1.))
    A=coo_matrix((np.concatenate(v),(np.concatenate(r),np.concatenate(c)))).tocsc()
    u=np.zeros(ms.shape);u[ms]=spsolve(A,np.full(n,(k*px)**2*4.0))
    im=Image.fromarray(np.sqrt(np.maximum(u,0)).astype('f')).resize((N,N),Image.BICUBIC); return np.asarray(im)*1.0
H=np.maximum(inflate(M),1e-4)
H=8.2*(1-np.exp(-(H/8.2)**1.15))
# --- gelaat ---------------------------------------------------------------------
H-= 1.5*blob(-8.3,2.3,1.25,1.0,10)               # oogkas
H+= .55*blob(-8.7,4.3,1.7,.55,-12)               # wenkbrauwboog
H+= .95*blob(-8.35,2.15,.85,.78)                 # oogbol
H+= .42*blob(-6.0,-.1,2.6,1.4,-20)                # jukbeen
H-= .22*blob(-5.0,-4.2,2.6,2.2,30)                # wang hol
H+= .45*blob(-8.6,-4.6,1.4,1.5)                  # rond de mond
H-= .45*blob(-4.6,5.2,1.8,2.2)                   # slaap
H+= .8*blob(-10.55,-1.75,.72,.62,20)             # neusvleugel
nl=curve([(-9.95,-.9),(-9.55,-1.6),(-9.5,-2.4),(-9.0,-3.6),(-8.7,-4.9)]); H-=.42*G(line(nl,.3),.34/px)
ng=curve([(-10.3,-.95),(-9.85,-1.3),(-9.8,-1.9),(-10.1,-2.35)]); H-=.8*G(line(ng,.22),.16/px)
H-= .8*blob(-11.2,-2.35,.42,.2,10)               # neusgat
lip=curve([(-11.1,-5.3),(-10.4,-5.32),(-9.6,-5.3),(-8.85,-5.2)]); H-=1.5*G(line(lip,.2),.15/px)
H+= .5*blob(-10.6,-4.8,.8,.3,-8)+.6*blob(-10.5,-6.0,.8,.38,8)
H-= .4*blob(-8.65,-5.2,.28,.36)+.5*blob(-10.0,-7.1,.9,.3)
H+= .4*blob(-9.4,-8.7,1.0,.9)
# kaaklijn / hals
jaw=curve([(-1.0,-2.6),(-1.6,-5.0),(-3.0,-7.4),(-5.6,-9.2),(-8.4,-10.2)])
below=mask(np.vstack([jaw,[(-9,-26),(16,-26),(16,-2)]])); H-=2.3*G(below,.6/px)*(1/(1+np.exp((X-3.5)/1.2)))
scm=curve([(1.6,-4.2),(.6,-8),(-1.6,-12.5),(-4.2,-18)]); H+=.55*G(line(scm,1.6),1.1/px)*1.6
# ooglid gesloten
lid=curve([(-9.35,1.75),(-8.9,1.35),(-8.25,1.2),(-7.55,1.45),(-7.1,1.75)]); H-=.8*G(line(lid,.16),.12/px)
fold=curve([(-9.3,2.55),(-8.75,3.0),(-8.0,2.95),(-7.2,2.4)]); H-=.5*G(line(fold,.16),.14/px)
EK=lambda P:[((x-.15)*1.28+.15,(y-.2)*1.28+.2) for x,y in P]
eb=lambda x,y,sx,sy,a=0:blob((x-.15)*1.28+.15,(y-.2)*1.28+.2,sx*1.28,sy*1.28,a)
# --- oor --------------------------------------------------------------------------
E=curve(EK([(-.9,1.4),(-.75,2.7),(.2,3.6),(1.5,3.6),(2.45,2.7),(2.6,1.3),(2.1,-.2),(1.35,-1.4),(.75,-2.6),(-.15,-3.0),(-.8,-2.4),(-.75,-1.3),(-.75,-.2)]),close=True)
Em=mask(E); d=edt(Em>.5)*px
H+=1.7*G(np.clip(d/.45,0,1),.10/px)*1.0
hel=curve(EK([(-.5,.75),(-.45,1.9),(.15,2.95),(1.4,3.05),(2.05,2.3),(2.1,1.2),(1.65,-.1),(1.1,-1.2)]))
H+=.75*G(line(hel,.8),.13/px)
sc=curve(EK([(.1,2.2),(1.2,2.45),(1.5,1.6),(1.35,.6),(.95,-.4)])); H-=.95*G(line(sc,.5),.13/px)
anti=curve(EK([(.35,1.75),(.95,1.6),(1.0,.7),(.75,-.35),(.35,-1.0),(-.15,-1.15)])); H+=.75*G(line(anti,.55),.14/px)
H-=2.3*eb(.12,.1,.48,.72,-8)                  # concha
H+=.9*eb(-.62,-.15,.22,.42)                    # tragus
H-=.5*eb(.15,-1.05,.2,.2)
# --- haar ---------------------------------------------------------------------------
hl=curve([(-8.75,10.1),(-7.7,9.6),(-6.7,8.2),(-6.1,6.6),(-4.9,5.6),(-3.6,4.9),(-2.9,3.6),(-2.4,1.6),(-2.1,-.3),(-1.35,-.2),(-1.4,2.0),(-.5,4.5),(1.6,5.2),(3.5,3.9),(3.75,1.5),(3.0,-1.0),(2.4,-3.0),(3.0,-4.8),(4.2,-6.6),(5.9,-8.2)])
hp=np.vstack([hl,[(14,-8),(14,18),(-12,18),(-12,11)]]); hm=mask(hp)*M; hs=G(hm,.22/px)
H+=.8*G(hm,.35/px)
def noise(seed,s): 
    r=np.random.default_rng(seed).standard_normal((N,N)); r=G(r,s); return r/r.std()
# haarstroom: vanaf de kruin naar voren/beneden
cx,cy=.9,1.6; ang=np.unwrap(np.arctan2(Y-cy,X-cx),axis=1); th=np.arctan2(X-cx,Y-cy); rad=np.hypot((X-cx)*1.02,(Y-cy)*.93)
q=rad+.55*th+.35*np.sin(th*1.7+.6)
rng=np.random.default_rng(11)
st=np.zeros_like(q)
for k,(f,a_) in enumerate([(2.1,1.0),(3.3,.8),(5.0,.45),(1.2,.7)]):
    st+=a_*np.sin(q*f+rng.uniform(0,6.28)+.9*np.sin(th*(1.3+.5*k)+k)+.4*noise(20+k,38))
st/=st.std()
H+=.075*st*hs
# --- licht ----------------------------------------------------------------------------
Hs=G(H,.05/px)
gy,gx=np.gradient(Hs,px); n=np.dstack([-gx,gy,np.ones_like(H)]); n/=np.linalg.norm(n,axis=2,keepdims=True)
def lam(l): l=np.array(l,float); l/=np.linalg.norm(l); return np.clip((n*l).sum(2),0,1)
key=lam((-.75,.55,.55)); fill=lam((.6,-.1,.6)); 
ao=np.clip((G(Hs,.9/px)-Hs)*.55,0,1.2)
skin=.13+.86*key**1.2+.13*fill-.50*ao
hair=.03+.42*key**1.35+.06*fill+.075*st*(.45+1.3*key)-.10*ao
skin-=.62*G(line(lid,.34),.07/px)*1.5            # wimpers
brow=mask(np.vstack([curve([(-9.95,4.35),(-9.0,4.95),(-7.6,4.95),(-6.2,4.15)]),curve([(-6.2,4.05),(-7.6,4.22),(-9.0,4.1),(-9.95,3.75)])])); skin-=.62*G(brow,.10/px)
lipm=mask(np.vstack([curve([(-11.8,-4.6),(-10.8,-4.55),(-9.6,-4.9),(-8.9,-5.2)]),curve([(-8.9,-5.2),(-9.6,-6.0),(-10.6,-6.5),(-11.6,-6.3)])])); skin-=.07*G(lipm,.1/px)
skin+=.13*blob(-10.2,-5.9,1.0,.7)+.05*blob(-5,-2,2.5,2.2)
es=G(Em,.08/px)
rand=G(line(E,.62),.10/px)*es; ooi=np.clip(skin+.24*np.clip((X+.6)/2,0,1)*np.clip(1.2-key*1.3,0,1)+.34*rand*np.clip(.95-skin,0,1)*1.6-.22*G(line(sc,.42),.1/px),0.02,.97)
skin=skin*(1-es)+ooi*es
hair=np.minimum(hair,.40)
F=skin*(1-hs)+hair*hs
# rand: kleuren naar buiten doortrekken zodat het silhouet schoon blijft
from scipy.ndimage import distance_transform_edt, rotate
core=edt(M>.5)>2.2
_,(iy,ix)=distance_transform_edt(~core,return_indices=True); F=F[iy,ix]
A=7
F=rotate(F,A,reshape=False,order=1,mode='nearest'); Mr=np.clip(rotate(M,A,reshape=False,order=1,mode='nearest'),0,1)
bg=.47+.11*X/R+.02*Y/R
rim=np.hypot(X,Y)/R
fade=np.clip((rim-.78)/.22,0,1)*np.clip((-7-Y)/5,0,1); F=F*(1-fade)+bg*fade
T=np.clip(F*Mr+bg*(1-Mr),0,1)
Image.fromarray((T*255).astype('u1')).resize((420,420),Image.LANCZOS).save(sys.argv[1] if len(sys.argv)>1 else 'toon.png')
