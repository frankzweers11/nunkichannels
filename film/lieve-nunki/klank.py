"""Muziek en geluid bij Lieve Nunki, helemaal berekend. Het motief is de aanhef op noten: Lie-ve Nun-ki.
Geen opnames, geen samples. python3 klank.py uit.wav"""
import sys, wave, json, os, numpy as np
C=os.path.abspath(os.path.join(os.path.dirname(__file__),'../../.cache/lieve-nunki'))+'/'
SR=48000; S1,S2,S3,S4,S5,S6,KA,D=0,8.5,20.5,28.5,39,53,68,75
n=int(SR*D); t=np.arange(n)/SR; R=np.random.default_rng(5)
droog=np.zeros((n,2)); nat=np.zeros((n,2)); db=lambda x:10**(x/20)
def sm(x,a,b): q=np.clip((x-a)/(b-a),0,1); return q*q*(3-2*q)
def venster(a,b,i=.6,o=.6): return sm(t,a-i/2,a+i/2)*(1-sm(t,b-o/2,b+o/2))
def band(lo,hi,seed,m=n,kleur=.5):
    X=np.fft.rfft(np.random.default_rng(seed).standard_normal(m)); f=np.fft.rfftfreq(m,1/SR)
    X*=1/(1+(lo/np.maximum(f,1))**4)/(1+(f/hi)**4)/np.maximum(f,20)**kleur; y=np.fft.irfft(X,m); return y/y.std()
def add(at,y,g,pan=0,galm=.35):
    i=int(at*SR); y=y[:max(0,n-i)]
    for c,p in ((0,np.sqrt((1-pan)/2)),(1,np.sqrt((1+pan)/2))): droog[i:i+len(y),c]+=y*g*p; nat[i:i+len(y),c]+=y*g*p*galm
def laag(y,g,galm=.1):
    for c in (0,1): droog[:,c]+=y[c]*g; nat[:,c]+=y[c]*g*galm
hz=lambda m:440*2**((m-69)/12)
def toets(m,d=4.5,h=1.0):
    """viltpiano: gedempte boventonen, een zachte hamer"""
    f=hz(m); u=np.arange(int(SR*d))/SR; y=0
    for k in range(1,9):
        fk=f*k*np.sqrt(1+.0004*k*k)
        if fk<9000: y=y+np.exp(-.62*(k-1)/h)*np.sin(2*np.pi*fk*u+k)*(np.exp(-u*(.75+.42*k)*(f/440)**.4)*.8+.2*np.exp(-u*7))
    ham=band(200,900,int(m*7),len(u))*np.exp(-u*70)*.10
    return (y+ham)*np.minimum(1,u/.006)*np.minimum(1,(d-u)/.3)
def bel(m,d=3.5):
    f=hz(m); u=np.arange(int(SR*d))/SR; return sum(a*np.sin(2*np.pi*f*q*u)*np.exp(-u*(1.6+.8*q)) for q,a in ((1,1),(2,.22),(3.01,.09)))*np.minimum(1,u/.012)
def strijk(noten,a,b,g,i=2.,o=2.,helder=1.):
    """een kleine strijkersgroep: drie licht ontstemde stemmen per noot, met zwelling"""
    i0,i1=int(max(0,a-i/2)*SR),int(min(D,b+o/2)*SR); u=t[i0:i1]; e=np.clip((u-a+i/2)/i,0,1)**1.5*np.clip((b+o/2-u)/o,0,1)**1.3
    for k,m in enumerate(noten):
        for c in (0,1):
            y=0
            for v,ct in enumerate((-5,1.5,6)):
                f=hz(m+ct/100); ph=2*np.pi*f*u+.10*np.sin(2*np.pi*(4.6+.3*v)*u+k+v+c*2)*min(1,f/300)
                for q in range(1,8): y=y+np.sin(q*ph+q*v+c*1.3*q)/q**(1.75/helder)*(1 if f*q<7000 else 0)
            pan=np.sqrt(.5+(.28 if c else -.28)*np.sin(k*2.1)); y=y*e*g*pan/3; droog[i0:i1,c]+=y*.6; nat[i0:i1,c]+=y*.55

# ---- 1 schrijven: potlood, kaars, het motief
schrijf=np.zeros(n)
for a,b in ((.7,3.0),(3.7,7.4)):
    halen=np.abs(np.sin(31*(t-a)/1.0))**1.5*(.55+.45*np.sin(7.3*t)**2); schrijf+=venster(a,b,.05,.05)*halen
y=band(1500,5200,31,kleur=.2)*schrijf; laag((y*.8,y),db(-37),.15)
kras=band(300,900,32)*schrijf; laag((kras,kras*.8),db(-46),.1)
kn=np.zeros(n); kn[(R.random(int(130))*S3*.88*SR).astype(int)]=R.uniform(.2,1,130); kn=np.convolve(kn,np.exp(-np.arange(300)/40)*R.standard_normal(300))[:n]; laag((kn,kn*.4),db(-37),.3)
kamer=band(50,300,33)*venster(0,S3,1,.3); laag((kamer,np.roll(kamer,9000)),db(-52))
MOT=[78,76,69,74]   # Lie - ve - Nun - ki
def motief(at,ts,g,tr=0,galm=.6,wie=toets,pan=0):
    for m,dt in zip(MOT,ts): add(at+dt,wie(m+tr),g,pan,galm)
motief(.9,(0,.55,1.1,1.75),db(-23))
for m,at,g in ((62,.9,-29),(57,2.65,-29),(59,4.0,-28),(66,4.4,-29),(74,5.3,-27),(73,5.85,-28),(71,6.4,-28),(69,7.1,-26),(55,5.4,-29),(57,7.3,-29)): add(at,toets(m),db(g),(m-66)/40,.6)
# ---- 2 vouwen: elke vouw een ritsel en een noot
def vouw(at,d,g):
    m=int(SR*d); u=np.arange(m)/m; y=band(900,6500,int(at*100),m,.15)*np.sin(np.pi*u)**.7*(.35+.65*(np.random.default_rng(int(at*77)).random(m//400+1).repeat(400)[:m]))**2
    add(at,y,db(g),-.05,.25); k=int(SR*.05); add(at+d*.93,band(500,3000,int(at*9),k)*np.exp(-np.arange(k)/SR*110),db(g+5),0,.3)
for a_,d,g in ((.9,1.1,-41),(2.35,1.0,-37),(3.6,.75,-36),(4.15,.7,-36),(5.15,.75,-36),(6.3,1.3,-39)): vouw(S2+a_,d,g)
for m,a_ in ((62,1.0),(69,1.6),(74,2.3),(66,3.35),(69,3.4),(71,4.35),(74,4.85),(78,5.85),(81,6.4),(78,6.9),(76,7.4),(69,7.95)): add(S2+a_,toets(m),db(-26),(m-70)/40,.6)
strijk((50,57,62,66),S2+2,S2+8.6,db(-38),3,2)
# de vlam steekt over
u=np.arange(int(SR*1.7))/SR; y=sum(np.sin(2*np.pi*np.cumsum(hz(m)*(1+.5*sm(u,0,1.3)*(1-sm(u,1.0,1.6))))/SR)*w for m,w in ((74,1),(81,.5),(86,.3)))*np.sin(np.pi*np.clip(u/1.7,0,1))**2; add(S2+8.2,y,db(-32),-.1,1)
y=band(200,1200,51,int(SR*1.6))*np.sin(np.pi*np.arange(int(SR*1.6))/SR/1.6)**2; add(S2+8.2,y,db(-40),-.2,.3)
motief(S2+9.75,(0,.35,.7,1.1),db(-24),0); add(S2+9.75,toets(50),db(-24),0,.6); add(S2+9.75,bel(86),db(-31),0,.9)
strijk((50,57,62,66,69),S2+9.9,S3+.6,db(-34),1.4,1.2)
# ---- 3 uitvaren
def zee(a,b,g,i=.6,o=.6,sn=4.3):
    v=venster(a,b,i,o); L=[]
    for c in (0,1): sw=.55+.45*np.sin(2*np.pi*t/sn+c*1.1); L.append(v*(band(40,260,10+c)*(.7+.3*sw)+.30*band(350,2200,20+c)*sw**2))
    laag(L,db(g),.05)
def klots(a,b,k,g):
    for _ in range(k):
        u=np.arange(int(SR*.16))/SR; f0=R.uniform(280,780); y=np.sin(2*np.pi*(f0*u+f0*1.6*u*u))*np.exp(-u*R.uniform(28,50))*np.minimum(1,u/.004); add(R.uniform(a,b),y,db(g)*R.uniform(.3,1),R.uniform(-.5,.5),.2)
zee(S3,S4,-33); klots(S3+.2,S4,34,-31); zee(S6,D,-37,3,5); klots(S6+.5,S6+9,30,-35)
strijk((50,57,62,66),S3+.2,S3+3.9,db(-30),1.6,1.6); strijk((47,59,62,66,69),S3+3.9,S3+6,db(-30),1.6,1.4); strijk((43,55,59,62,69),S3+5.9,S4+.1,db(-29),1.4,.5)
for k,(m,a_) in enumerate(((78,.3),(76,.95),(69,1.6),(74,2.3),(78,3.9),(81,4.4),(83,4.9),(81,5.7),(78,6.5),(76,7.1))): add(S3+a_,toets(m),db(-22),(m-74)/30,.6)
for k in range(20): add(S3+.3+k*.375,toets((50,57,62,66,69,66,62,57)[k%8]+(0 if k<10 else (-3 if k<15 else -7))),db(-32),-.2+.02*k,.5)
# ---- 4 storm
v=venster(S4,S5-.6,.08,1.6)
for c in (0,1):
    w=band(150,520,61+c)*(.5+.5*np.sin(2*np.pi*t/3.7+c))**2+.55*band(520,1300,63+c)*np.maximum(0,np.sin(2*np.pi*t/2.3+1+c*.7))**3
    reg=band(1800,9000,65+c,kleur=.35); golf=band(30,170,67+c)*(.6+.4*np.sin(2*np.pi*t/2.9+c))
    y=v*(w*db(-28)+reg*db(-33)+golf*db(-23)); droog[:,c]+=y; nat[:,c]+=y*.08
u=np.arange(int(SR*5))/SR
for at,g in ((S4+.02,-20),(S4+3.95,-11)):
    y=band(28,150,int(at),len(u))*np.exp(-u*.95)*(1+.8*np.sin(u*13)*np.exp(-u))+.35*band(150,1400,int(at)+1,len(u))*np.exp(-u*5); add(at,y*np.minimum(1,u/.012),db(g),.1,.4)
strijk((38,45,50,53),S4+.2,S4+4.2,db(-27),.8,1,1.2); strijk((37,44,50,56),S4+4.0,S4+6.6,db(-26),1,1,1.3); strijk((36,43,51,54),S4+6.4,S4+8.4,db(-26),1,.5,1.3)
for k in range(33): add(S4+.15+k*.245,toets((50,53,57,56)[k%4]-(0,1,2)[min(2,k//12)]),db(-28+.12*k),.3*(-1)**k,.35)
for m,a_ in ((77,1.0),(76,1.5),(69,2.0),(77,4.9),(75,5.5),(68,6.1),(77,7.3)): add(S4+a_,toets(m),db(-22),.1,.6)
y=band(1800,8000,71,int(SR*.9),.2)*np.exp(-np.arange(int(SR*.9))/SR*5); add(S4+8.3,y,db(-31),0,.5)   # sissend uit
# ---- 5 tussen de sterren: bijna niets
stil=band(60,240,72)*venster(S5,S6+1,3,2); laag((stil,np.roll(stil,20000)),db(-49))
strijk((74,81),S5+1.5,S5+7,db(-43),4,3); strijk((62,69),S5+3.5,S5+7.5,db(-41),3,2)
RA=S5+6.6
for m,a_ in ((78,2.0),(76,2.9)): add(S5+a_,bel(m),db(-27),-.4,1); 
for m,a_ in ((78,4.6),(76,5.4)): add(S5+a_,toets(m),db(-25),-.35,.8)
k=int(SR*.12); add(RA,band(180,900,73,k)*np.exp(-np.arange(k)/SR*45),db(-27),.05,.6)   # papier raakt papier
u=np.arange(int(SR*.4))/SR; add(RA+.02,np.sin(2*np.pi*(190*u-60*u*u))*np.exp(-u*14),db(-24),.05,.6)
klots(RA+.3,RA+4,9,-33); klots(S5+1,RA-1,6,-37)
for m,a_ in ((69,1.0),(74,1.75)): add(RA+a_,toets(m,6),db(-19),.35,.9); add(RA+a_,bel(m+12),db(-30),.35,1)   # de ander maakt het motief af
strijk((50,57,62,66,69),RA+1.8,S6+.3,db(-32),3,1.6)
motief(RA+4.2,(0,.5,1.0,1.5),db(-25),0,.8); add(RA+4.2,toets(47),db(-25),0,.6); add(RA+5.7,toets(55),db(-25),0,.6)
# ---- 6 antwoord: elk lichtje een toon
toon=[62,66,69,74,76,78,81,83,86,88,90]
L=json.load(open(C+'lichtjes.json'))
for i,(x,y,tt) in enumerate(L): add(S6+tt+.25,bel(toon[(i*7+i//5)%11]+(12 if i%9==8 else 0),3),db(-30)*(20/(y+3))**.35,float(np.clip(x/(y*.6),-.85,.85)),.8)
for noten,a_,b_,g in (((50,57,62,66),.2,2.6,-31),((47,54,62,69),2.5,4.6,-30),((43,55,59,66),4.5,6.6,-29),((45,57,61,64,71),6.5,9.3,-27)): strijk(noten,S6+a_,S6+b_,db(g),1.4,1.2,1.05)
for k in range(38): add(S6+.3+k*.245,toets(((50,57,62,66),(47,54,62,66),(43,50,59,66),(45,52,61,64))[min(3,int((k*.245+.3)//2.2))][k%4]+12),db(-33+.16*k),.25*np.sin(k),.5)
motief(S6+.6,(0,.55,1.1,1.7),db(-22)); motief(S6+4.7,(0,.5,1.0,1.5),db(-21),0); 
AN=S6+9.75
strijk((38,50,57,62,66,69,74,78,81),AN,KA+.6,db(-25),1.0,5,1.15); add(AN,toets(38,7),db(-17),0,.6); add(AN,toets(50,7),db(-20),0,.6)
for m,dt in zip((90,88,81,86),(0,.6,1.2,1.95)): add(AN+dt,bel(m,5),db(-22),0,1.1); add(AN+dt,toets(m-12,6),db(-18),0,.8)
u=np.arange(int(SR*3))/SR; add(AN-.05,band(2500,9000,81,len(u),.2)*np.exp(-u*1.6)*np.minimum(1,u/.5),db(-43),0,1)
# ---- slot
motief(KA+1.0,(0,.6,1.2,2.0),db(-23),0,.9); add(KA+3.0,toets(50,4),db(-24),0,.7); add(KA+3.0,toets(57,4),db(-27),0,.7)
# ---- galm en eindmix
u=np.arange(int(SR*3.2))/SR; N2=2**int(np.ceil(np.log2(n+len(u))))
for c in (0,1):
    ir=band(180,4800,90+c,len(u),.25)*np.exp(-u*1.9)*np.minimum(1,u/.02); ir/=np.sqrt((ir**2).sum())
    droog[:,c]+=.75*np.fft.irfft(np.fft.rfft(nat[:,c],N2)*np.fft.rfft(ir,N2),N2)[:n]
mix=droog*(np.clip(t/.3,0,1)*np.clip((D-t)/1.5,0,1))[:,None]*db(5)
mix=np.tanh(mix*1.15)/1.15; pk=abs(mix).max(); mix*=min(1,db(-1.5)/pk)
print('piek %.1f dB'%(20*np.log10(abs(mix).max())))
print(' '.join('%d:%.0f'%(s,20*np.log10(np.sqrt((mix[s*SR:(s+2)*SR]**2).mean())+1e-9)) for s in range(0,int(D)-1,2)))
w=wave.open(sys.argv[1],'wb'); w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR); w.writeframes((mix*32767).astype('<i2').tobytes()); w.close()
