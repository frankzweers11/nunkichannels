#!/usr/bin/env python3
"""Zet de losse stukjes uit ruw/ per alinea aan elkaar en maakt er de geluidsbestanden van de wand van.
   python3 documentatie/zelfportret-opus-5-6-luisteraar/voorlezen/zet-samen.py nl [--meet]     (--meet: alleen de lijst van te luide zinnen)
Per zin kiest hij de zachtste opname die er is; liever twee zinnen uit dezelfde opname dan heen en weer. Elke zin gaat naar
hetzelfde volume. Uit: httpdocs/<slug>/stem/<taal>-<alinea>.mp3 (een lange alinea in delen a, b, c) en
scripts/stem/<slug>.lijn.json met de tijd per woord; scripts/build.py zet die tijden in de wand. Daarna: build.py."""
import array,concurrent.futures as cf,hashlib,html,json,math,pathlib,re,subprocess,sys
P=pathlib.Path(__file__).resolve().parent;ROOT=P.parents[2];SLUG=P.parent.name;SR=44100
TAAL=sys.argv[1];MEET='--meet' in sys.argv
DOEL=-21.5;STIL=.27;LANG=58                          # LUFS; stilte tussen twee knippen (boven op .25 s staart); langste bestand in s
ZACHT=-29.0                                          # luider dan dit klinkt de gewone stem, niet de zachte
def pcm(f):return array.array('h',subprocess.run(['ffmpeg','-v','error','-nostdin','-i',str(f),'-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True,check=True).stdout)
def kaal(s):return re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>','',s))).strip()
def zinnen(t):
    k=[0]+[i+1 for i in range(1,len(t)-1) if t[i]==' ' and t[i-1] in '.?!' and not t[i+1].islower()]+[len(t)+1]
    return [(a,b-1) for a,b in zip(k,k[1:])]
def rms(x):return 10*math.log10(max(1,sum(v*v for v in x)/max(1,len(x)))/32768**2)
wand=(ROOT/f'httpdocs/{SLUG}/index.html').read_text()
blok=re.search(rf'id="?tekst-{TAAL}"?[^>]*>([\s\S]*?)</(?:div|section|article)>',wand)[1]
alineas=[kaal(m) for m in re.findall(r'<p[^>]*>([\s\S]*?)</p>',blok)]
class Opname:
    def __init__(o,j,vast=False):
        m=json.loads(j.read_text());o.f=j.stem;o.t=m['tekst'];o.vast=vast;o.x=pcm(j.with_suffix('.mp3'));n=SR//100
        tt=m['tijden'];s=''.join(tt['characters']);i=s.index(o.t);o.b=tt['character_start_times_seconds'][i:i+len(o.t)];o.e=tt['character_end_times_seconds'][i:i+len(o.t)]
        o.db=[rms(o.x[k:k+n]) for k in range(0,len(o.x)-n,n)]
    def rand(o,a,z):                                 # waar de zin hoorbaar begint en ophoudt, zonder in de buurzin te komen
        t0,t1=o.b[a],o.e[z-1];lo=(o.e[a-1]+t0)/2 if a else 0;hi=(t1+o.b[z+1])/2 if z+1<len(o.t) else len(o.x)/SR
        top=max(o.db[int(t0*100):int(t1*100)+1] or [-40]);dr=max(-52,top-34)
        # de stilste plek vlak voor en na de zin is de knip
        k=[i for i in range(int(lo*100),min(len(o.db),int(hi*100)+1)) if o.db[i]>dr]
        van=max(lo-.12 if a else 0,(k[0]/100 if k else t0)-.05);tot=min(hi+.10 if z+1<len(o.t) else len(o.x)/SR,(k[-1]+1)/100+.20 if k else t1+.2);return van,tot
    def luid(o,a,z):
        s=[v for v in o.db[int(o.b[a]*100):int(o.e[z-1]*100)+1] if v>-55] or [-40];return 10*math.log10(sum(10**(v/10) for v in s)/len(s))
def laad():
    js=sorted((P/'ruw').glob(f'{TAAL}-*.json'));vast=[P.parent/f'stemproef/ruw/{TAAL}-{k}-c.json' for k in range(1,10)]
    with cf.ThreadPoolExecutor(8) as p:return list(p.map(Opname,js))+list(p.map(lambda j:Opname(j,True),[j for j in vast if j.exists()]))
def kies(nr,t,op):
    """per zin (opname, begin, eind) in die opname"""
    zz=zinnen(t);kand=[]
    for a,z in zz:
        r=[]
        for o in op:
            if o.f.startswith(TAAL) and (o.vast or o.f.split('-')[1]==f'{nr:02d}'):
                i=t.find(o.t)
                if i>=0 and i<=a and z<=i+len(o.t):r.append((o,a-i,z-i,o.luid(a-i,z-i)))
        kand.append(r)
    if not all(kand):return zz,None
    best=[(0,None)]*len(kand);kost=[[None]*len(r) for r in kand]
    for s,r in enumerate(kand):
        for q,(o,a,z,l) in enumerate(r):
            eigen=0 if o.vast else max(0,l-ZACHT+1.5)+(.3 if z-a<30 else 0)
            if not s:kost[s][q]=(eigen,None);continue
            v=min(((kost[s-1][p][0]+(0 if kand[s-1][p][0] is o else 1.2),p) for p in range(len(kand[s-1]))))
            kost[s][q]=(eigen+v[0],v[1])
    q=min(range(len(kost[-1])),key=lambda i:kost[-1][i][0]);uit=[]
    for s in range(len(kand)-1,-1,-1):uit.append(kand[s][q]);q=kost[s][q][1] if s else 0
    return zz,uit[::-1]
def maak(nr,t,zz,keus):
    # aaneengesloten zinnen uit dezelfde opname blijven aan elkaar, met hun eigen pauze
    groepen=[]
    for (a,z),(o,oa,oz,l) in zip(zz,keus):
        if groepen and groepen[-1]['o'] is o and groepen[-1]['oz']+1==oa:g=groepen[-1];g['oz']=oz;g['zin'].append((a,z,oa,oz,l))
        else:groepen.append({'o':o,'oa':oa,'oz':oz,'zin':[(a,z,oa,oz,l)]})
    stukken=[]
    for g in groepen:
        o=g['o'];van,tot=o.rand(g['oa'],g['oz']);x=array.array('d',(v/32768 for v in o.x[int(van*SR):int(tot*SR)]))
        gem=10*math.log10(sum(10**(z[4]/10)*(z[3]-z[2]) for z in g['zin'])/sum(z[3]-z[2] for z in g['zin']))
        # elke zin naar hetzelfde volume; een heel korte zin gaat deels met zijn buren mee. de overgang ligt in de pauze
        punt=[]
        for a,z,oa,oz,l in g['zin']:
            w=min(1,(o.e[oz-1]-o.b[oa])/1.6);punt.append((o.b[oa]-van,o.e[oz-1]-van,(-28-(w*l+(1-w)*gem))*.88))
        k=0
        for i in range(len(x)):
            s=i/SR
            while k<len(punt)-1 and s>punt[k+1][0]:k+=1
            d=punt[k][2]
            if k<len(punt)-1 and s>punt[k][1]:u=(s-punt[k][1])/max(.01,punt[k+1][0]-punt[k][1]);d+=(punt[k+1][2]-d)*min(1,u)
            x[i]*=10**(d/20)
        for i in range(min(len(x),int(.012*SR))):x[i]*=i/(.012*SR)
        m=int(.13*SR)
        for i in range(min(len(x),m)):x[-1-i]*=i/m
        w=[]
        for a,z,oa,oz,l in g['zin']:
            for q in re.finditer(r'\S+',o.t[oa:oz]):w.append([max(0,o.b[oa+q.start()]-van),min(tot-van,o.e[oa+q.end()-1]-van)])
        stukken.append({'x':x,'w':w,'a':g['zin'][0][0],'z':g['zin'][-1][1]})
    # verdelen over bestanden
    duur=sum(len(s['x'])/SR+STIL for s in stukken);n=max(1,math.ceil(duur/LANG));per=duur/n;del_=[[]];som=0
    for s in stukken:
        d=len(s['x'])/SR+STIL
        if len(del_)<n and som+d/2>per*len(del_):del_.append([])
        del_[-1].append(s);som+=d
    uit=[]
    for i,dl in enumerate(del_):
        naam=f'{TAAL}-{nr:02d}'+('abcdefgh'[i] if len(del_)>1 else '');y=array.array('f');w=[]
        for s in dl:
            if y:y.extend([0.0]*int(STIL*SR))
            o=len(y)/SR;w+=[[a+o,b+o] for a,b in s['w']];y.extend(array.array('f',s['x']))
        uit.append((naam,nr,dl[0]['a'],dl[-1]['z'],y,w))
    return uit
def schrijf(u):
    naam,nr,a,z,y,w=u;doel=ROOT/f'httpdocs/{SLUG}/stem/{naam}.mp3';in_=['-f','f32le','-ar',str(SR),'-ac','1','-i','-'];d=y.tobytes()
    lim='alimiter=limit=0.84:attack=4:release=60:level=false'
    def luid(g):
        e=subprocess.run(['ffmpeg','-hide_banner','-y',*in_,'-af',f'volume={g:.2f}dB,{lim},ebur128','-f','null','-'],input=d,capture_output=True,check=True).stderr.decode();return float(re.search(r'I:\s+(\S+) LUFS',e[e.rindex('Summary:'):])[1])
    g=DOEL-luid(0);g+=DOEL-luid(g)
    subprocess.run(['ffmpeg','-v','error','-y',*in_,'-af',f'volume={g:.2f}dB,{lim}','-ac','1','-b:a','64k','-write_xing','0','-id3v2_version','0','-map_metadata','-1',str(doel)],input=d,check=True)
    t=alineas[nr][a:z];cs=[];vorig=0
    for s,e in w:s,e=round(s*100),round(e*100);cs+=[s-vorig,max(1,e-s)];vorig=max(s+1,e)
    som=0
    for c in t:som=(som*31+ord(c))%1000003
    return {'f':f'{naam}.mp3?v='+hashlib.sha1(doel.read_bytes()).hexdigest()[:6],'nr':nr,'van':a,'tot':z,'som':som,'duur':round(len(y)/SR,2),'w':cs},doel.stat().st_size
if __name__=='__main__':
    op=laad();werk=[];luid=[];mist=[];alle=[]
    for nr,t in enumerate(alineas):
        if not nr:continue
        zz,keus=kies(nr,t,op)
        if keus is None:mist.append(nr);continue
        for i,((a,z),(o,oa,oz,l)) in enumerate(zip(zz,keus)):
            if not o.vast:alle.append(l)
            if l>ZACHT+1.5 and not o.vast:luid.append((round(l,1),f'{nr:02d}.{i}',z-a,t[a:z][:60]))
        werk.append((nr,t,zz,keus))
    print('ontbreekt:',mist or 'niets');alle.sort();print(len(alle),'zinnen; volume ruw mediaan',round(alle[len(alle)//2],1),'90%',round(alle[int(len(alle)*.9)],1),'|',len(luid),'luider dan',ZACHT+1.5,'samen',sum(l[2] for l in luid),'letters')
    if MEET:
        for l in sorted(luid,reverse=True):print(*l)
        sys.exit()
    (ROOT/f'httpdocs/{SLUG}/stem').mkdir(exist_ok=True)
    with cf.ProcessPoolExecutor(6) as p:delen=[d for r in p.map(maak,*zip(*werk)) for d in r]
    with cf.ThreadPoolExecutor(6) as p:r=list(p.map(schrijf,delen))
    houd={x['f'].split('?')[0] for x,_ in r}
    for f in (ROOT/f'httpdocs/{SLUG}/stem').glob(f'{TAAL}-*.mp3'):
        if f.name not in houd:f.unlink()
    J=ROOT/f'scripts/stem/{SLUG}.lijn.json';alles=json.loads(J.read_text()) if J.exists() else {};alles[TAAL]=[x for x,_ in r]
    J.write_text('{\n'+',\n'.join(json.dumps(k)+': [\n'+',\n'.join(json.dumps(x,separators=(',',':')) for x in v)+'\n]' for k,v in alles.items())+'\n}\n')
    print(len(r),'bestanden,',round(sum(x['duur'] for x,_ in r)/60,1),'min,',round(sum(b for _,b in r)/1e6,1),'MB, langste',max(x['duur'] for x,_ in r),'s; tijden',J.stat().st_size//1000,'kB')
    # luisterpagina: per bestand de tekst, elke zin met zijn nummer voor neem.mjs ('07.14 opnieuw')
    v=lambda x:html.escape(x);blokken=[]
    for x,_ in r:
        t=alineas[x['nr']];zz=[f'<span><b>{x["nr"]:02d}.{i}</b> {v(t[a:z])}</span>' for i,(a,z) in enumerate(zinnen(t)) if a>=x['van'] and z<=x['tot']]
        blokken.append(f'<section><h2>{x["f"].split(".")[0]}</h2><audio controls preload="none" src="../../../httpdocs/{SLUG}/stem/{x["f"].split("?")[0]}"></audio><p>{" ".join(zz)}</p></section>')
    (P/f'luister-{TAAL}.html').write_text('<!doctype html><html lang="nl"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>De hele lijn, voorgelezen</title><style>body{font:18px/1.55 Georgia,serif;max-width:44em;margin:2em auto;padding:0 1em;background:#739ebf;color:#0e1d30}h2{font-size:1em;margin:2em 0 .3em}audio{width:100%}b{font:600 .68em system-ui;opacity:.7}</style><h1>De hele lijn, voorgelezen</h1><p>Klopt een zin niet, noem dan het nummer dat ervoor staat.</p>'+''.join(blokken)+'</html>')
