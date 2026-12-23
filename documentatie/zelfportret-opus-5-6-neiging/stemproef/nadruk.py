# Hoeveel nadruk zit er in een opname? Toonbereik in halve tonen en de toon per tiende seconde.
#   python3 nadruk.py net/nl-binnen-*.mp3   (heeft numpy en ffmpeg nodig)
import subprocess,numpy as np,sys
SR=16000
def laad(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-nostdin','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32)
def f0(x):
    H=160;W=640;P=[];E=[]
    for i in range(0,len(x)-W,H):
        s=x[i:i+W]*np.hanning(W);e=np.sqrt((s**2).mean());E.append(e);a=np.fft.irfft(np.abs(np.fft.rfft(s,2048))**2)[:400];lo,hi=SR//350,SR//65
        k=lo+np.argmax(a[lo:hi]);P.append(SR/k if a[k]>.45*a[0] and e>.012 else np.nan)
    return np.array(P),np.array(E)
for v in sys.argv[1:]:
    x=laad(f'{v}');p,e=f0(x);m=np.nanmedian(p);p=np.where(p>1.55*m,p/2,p);p=np.where(p<.62*m,p*2,p)
    q=np.array([np.nanmedian(p[max(0,i-3):i+4]) if np.sum(~np.isnan(p[max(0,i-3):i+4]))>3 else np.nan for i in range(len(p))]);st=12*np.log2(q/np.nanmedian(q));z=st[~np.isnan(st)];db=20*np.log10(e[e>.012])
    print(v,f'{len(x)/SR:.2f}s {m:.0f}Hz bereik {np.percentile(z,95)-np.percentile(z,5):.1f} spreiding {z.std():.1f} top +{np.percentile(db,97)-np.median(db):.1f}dB |',' '.join('..' if np.isnan(st[i]) else f'{st[i]:+.0f}' for i in range(0,len(st),10)))
