#!/usr/bin/env python3
"""Maakt van ruw/ de nette opnames in net/: stilte eraf, even luid (-21 LUFS, een begrenzer houdt de pieken onder -1,5 dB), mono mp3 64 kbit/s.
Zet in opnames.json per opname de duur en per woord [begin letter, eind letter, begin s, eind s] na het knippen."""
import array,concurrent.futures as cf,json,math,pathlib,re,subprocess
P=pathlib.Path(__file__).resolve().parent;SR=44100
def ff(*a,uit=None):return subprocess.run(['ffmpeg','-hide_banner','-nostdin','-y',*map(str,a)],capture_output=True,check=True)
def luid(*a):
    e=ff(*a,'-af','ebur128=peak=sample','-f','null','-').stderr.decode();e=e[e.rindex('Summary:'):]
    return float(re.search(r'I:\s+(\S+) LUFS',e)[1]),float(re.search(r'Peak:\s+(\S+) dBFS',e)[1])
def maak(j):
    m=json.loads(j.read_text());mp3=j.with_suffix('.mp3');x=array.array('h',ff('-i',mp3,'-ac','1','-ar',SR,'-f','s16le','-').stdout)
    n=SR//100;db=[20*math.log10(max(1,math.sqrt(sum(v*v for v in x[i:i+n])/n))/32768) for i in range(0,len(x)-n,n)]
    hoor=[i for i,v in enumerate(db) if v>-46];van=max(0,hoor[0]/100-.05);tot=min(len(x)/SR,hoor[-1]/100+.20)
    knip=['-ss',f'{van:.3f}','-to',f'{tot:.3f}','-i',mp3];I,piek=luid(*knip);g=-21-I;uit=P/'net'/mp3.name
    ff(*knip,'-af',f'volume={g:.2f}dB,alimiter=limit=0.84:attack=4:release=60:level=false,afade=t=in:d=0.01,afade=t=out:st={tot-van-.12:.3f}:d=0.12','-ac','1','-b:a','64k','-write_xing','0','-id3v2_version','0','-map_metadata','-1',uit)
    t=m['tijden'];s=''.join(t['characters']);o=s.index(m['tekst']);b=t['character_start_times_seconds'];e=t['character_end_times_seconds']
    w=[[k.start(),k.end(),round(max(0,b[o+k.start()]-van),3),round(min(tot-van,e[o+k.end()-1]-van),3)] for k in re.finditer(r'\S+',m['tekst'])]
    na=luid('-i',uit)
    return{'f':mp3.name,'zin':m['zin'],'v':m['versie'],'tekst':m['tekst'],'voor':m['voor'],'seed':m['seed'],'duur':round(tot-van,2),'gain':round(g,1),'lufs':na[0],'piek':na[1],'begrensd':round(max(0,piek+g+1.5),1),'kb':round(uit.stat().st_size/1000,1),'woorden':w}
(P/'net').mkdir(exist_ok=True)
with cf.ThreadPoolExecutor(6) as p:r=list(p.map(maak,sorted((P/'ruw').glob('*.json'))))
(P/'opnames.json').write_text('[\n'+',\n'.join(json.dumps(x,ensure_ascii=False) for x in r)+'\n]\n')
for x in r:print(x['f'],x['duur'],'s',x['gain'],'dB ->',x['lufs'],'LUFS piek',x['piek'],'begrensd',x['begrensd'],x['kb'],'kB, laatste woord',x['woorden'][-1][2:])
for v in'abc':print(v,round(sum(x['duur'] for x in r if x['v']==v),1),'s',round(sum(x['kb'] for x in r if x['v']==v)),'kB')
