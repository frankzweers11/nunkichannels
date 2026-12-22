#!/usr/bin/env python3
"""Zet de gekozen opnames (keuze.json) als base64 in de wand Fable 5.2, in de regel `const VO=[...]`.
Draai daarna scripts/build.py. Andere opname kiezen: pas keuze.json aan en draai dit opnieuw."""
import base64,json,math,pathlib,re,subprocess,tempfile
P=pathlib.Path(__file__).resolve().parent;ROOT=P.parents[2]
WAND=ROOT/'httpdocs/zelfportret-fable-5-2/index.html'
KNIP='silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.04,areverse,silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.12,areverse,afade=t=in:d=0.01'
def ff(*a):return subprocess.run(['ffmpeg','-hide_banner','-y',*map(str,a)],capture_output=True,text=True,check=True).stderr
def maak(i,v):
    with tempfile.TemporaryDirectory() as t:
        w=t+'/a.wav';o=t+'/a.mp3';ff('-i',P/'ruw'/f'{i:02d}-{v}.mp3','-ac','1','-af',KNIP,w)
        e=ff('-i',w,'-af','volumedetect','-f','null','-');rms,piek=(float(re.search(k+r'_volume: (\S+)',e)[1]) for k in('mean','max'))
        g=min(-18-rms,-1.5-piek)   # even luid op gevoel, zonder te clippen
        ff('-i',w,'-af',f'volume={g:.2f}dB','-b:a','64k','-write_xing','0','-id3v2_version','0','-map_metadata','-1',o)
        b=pathlib.Path(o).read_bytes();print(f'{i:02d}-{v} {g:+.1f} dB, rms {rms+g:.1f}, piek {piek+g:.1f}, {len(b)} bytes');return base64.b64encode(b).decode()
keuze=json.loads((P/'keuze.json').read_text())
vo='const VO='+json.dumps([maak(i,v) for i,(_,v) in enumerate(keuze)],separators=(',',':'))+';'
s=WAND.read_text();s,n=re.subn(r'^const VO=\[.*\];$',lambda m:vo,s,flags=re.M);assert n==1,n
WAND.write_text(s);print('in de wand:',len(vo)//1024,'kB')
