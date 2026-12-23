#!/usr/bin/env python3
"""Zet de gekozen opnames (keuze.json) met hun tijd per woord in scripts/stem/zelfportret-opus-5-6-luisteraar.json.
scripts/build.py zet ze daarna in de wand, per taal. Andere opname kiezen: pas keuze.json aan, draai dit en dan de build."""
import base64,json,pathlib
P=pathlib.Path(__file__).resolve().parent;UIT=P.parents[2]/'scripts/stem/zelfportret-opus-5-6-luisteraar.json'
op={x['f']:x for x in json.loads((P/'opnames.json').read_text())};uit={}
for taal,keuze in json.loads((P/'keuze.json').read_text()).items():
    uit[taal]=[]
    for i,v in enumerate(keuze):
        f=f'{taal}-{i+1}-{v}.mp3';x=op[f]
        uit[taal].append({'t':x['tekst'],'w':[[round(w[2],2),round(w[3],2)] for w in x['woorden']],'a':base64.b64encode((P/'net'/f).read_bytes()).decode()})
UIT.parent.mkdir(exist_ok=True);UIT.write_text('{\n'+',\n'.join(json.dumps(t)+': [\n'+',\n'.join(json.dumps(z,ensure_ascii=False,separators=(',',':')) for z in r)+'\n]' for t,r in uit.items())+'\n}\n')
print(UIT.name,UIT.stat().st_size//1000,'kB',{t:len(r) for t,r in uit.items()})
