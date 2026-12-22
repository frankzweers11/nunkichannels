"""Geluid bij het proefshot, helemaal berekend: water, papier, een toon per lichtje, en Nunki die antwoordt."""
import sys, wave, numpy as np
SR=48000; D=10.0; n=int(SR*D); t=np.arange(n)/SR; R=np.random.default_rng(5)
mix=np.zeros((n,2))
db=lambda x:10**(x/20)
def band(lo,hi,seed):
    """ruis tussen lo en hi Hz, via het spectrum, genormaliseerd op RMS 1"""
    X=np.fft.rfft(np.random.default_rng(seed).standard_normal(n)); f=np.fft.rfftfreq(n,1/SR)
    X*=1/(1+(lo/np.maximum(f,1))**4)/(1+(f/hi)**4)/np.sqrt(np.maximum(f,20)); y=np.fft.irfft(X,n); return y/y.std()
# zee: laag bed en trage golfslag, links en rechts verschillend
for c in (0,1):
    sw=.55+.45*np.sin(2*np.pi*t/4.3+c*1.1-.6)
    mix[:,c]+=band(40,260,10+c)*db(-35)*(.7+.3*sw)+band(350,2200,20+c)*db(-46)*sw**2
def add(at,y,pan=0,g=1):
    i=int(at*SR); y=y[:max(0,n-i)]
    mix[i:i+len(y),0]+=y*g*np.sqrt((1-pan)/2); mix[i:i+len(y),1]+=y*g*np.sqrt((1+pan)/2)
# klotsen tegen het papier: dalende belletjes, dichtbij in het begin
for k in range(46):
    at=R.uniform(.1,9.6); u=np.arange(int(SR*.16))/SR; f0=R.uniform(280,780)
    y=np.sin(2*np.pi*(f0*u+f0*1.6*u*u))*np.exp(-u*R.uniform(28,50))*np.minimum(1,u/.004)
    add(at,y,R.uniform(-.5,.5),db(-27)*(1-.65*at/10)*R.uniform(.4,1))
# papier dat kraakt
for at in (.55,.72,2.1,2.18,3.6):
    m=int(SR*.05); y=np.diff(R.standard_normal(m+1))*np.exp(-np.arange(m)/SR*90)*(R.random(m)>.93); add(at,y,.15,db(-23))
# de lichtjes: zelfde volgorde en plaats als in scene.py
def bel(f,dur,h=((1,1),(2.0,.28),(3.01,.10))):
    u=np.arange(int(SR*dur))/SR; return sum(a*np.sin(2*np.pi*f*q*u)*np.exp(-u*(2.0+1.1*q)) for q,a in h)*np.minimum(1,u/.012)
spots=[(-7.5,17,150),(6.5,24,163),(-15,34,172),(15.5,38,158),(-3.6,44,181),(25,56,168),(-28,60,186),(9,68,176),(-13,76,194),(38,82,190),(-44,88,199),(22,95,203),(2,104,197),(-26,112,207),(50,116,211),(-60,120,205)]
toon=[220,261.63,329.63,392,440,493.88,587.33,659.26]
for i,(x,y,f) in enumerate(sorted(spots,key=lambda s:s[2])):
    add(f/24,bel(toon[i%8]*(2 if i>=8 else 1),2.6),float(np.clip(x/(y*.6),-.8,.8)),db(-25)*(20/(y+3))**.45)
# Nunki antwoordt
add(205/24,bel(1318.5,2,((1,1),(1.5,.4),(2,.3),(.5,.5))),0,db(-19))
# zachte grondtoon onder de tweede helft
env=np.clip((t-5.5)/3.5,0,1)**2
for c in (0,1): mix[:,c]+=env*db(-34)*(np.sin(2*np.pi*(110+.15*c)*t)+.6*np.sin(2*np.pi*(164.8-.2*c)*t))
# ruimte: korte galm door te vouwen met uitstervende ruis
u=np.arange(int(SR*1.8))/SR; N2=2**20
for c in (0,1):
    ir=np.random.default_rng(90+c).standard_normal(len(u))*np.exp(-u*3.4); ir/=np.sqrt((ir**2).sum())
    mix[:,c]+=.30*np.fft.irfft(np.fft.rfft(mix[:,c],N2)*np.fft.rfft(ir,N2),N2)[:n]
mix*=(np.clip(t/.5,0,1)*np.clip((D-t)/.55,0,1))[:,None]
mix*=db(8); pk=abs(mix).max(); mix*=min(1,db(-3)/pk); print('piek dB',20*np.log10(abs(mix).max()))
for s in range(10): print(s,'s RMS',round(20*np.log10(np.sqrt((mix[s*SR:(s+1)*SR]**2).mean())),1))
w=wave.open(sys.argv[1],'wb'); w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR); w.writeframes((mix*32767).astype('<i2').tobytes()); w.close()
