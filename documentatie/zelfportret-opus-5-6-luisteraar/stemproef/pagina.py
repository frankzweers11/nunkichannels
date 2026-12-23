#!/usr/bin/env python3
"""Maakt luisterproef.html uit opnames.json en net/: per zin kiezen welke opname in de wand komt. Alles zit in het ene bestand."""
import base64,json,pathlib,re
P=pathlib.Path(__file__).resolve().parent;ROOT=P.parents[2]
b64=lambda f:base64.b64encode((P/'net'/f).read_bytes()).decode()
NAAM={'a':'eerste','b':'tweede','c':'zachter'}
LET={(1,'b'):'Een computer die meeluisterde verstond in de tweede "bij mij" niet goed. Let daar even op.'}
op=json.loads((P/'opnames.json').read_text());rij=[]
for z in range(1,10):
    o=sorted((x for x in op if x['zin']==z and x['f'].startswith('nl-')),key=lambda x:x['v'])
    rij.append({'z':z,'tekst':o[0]['tekst'],'let':' '.join(t for (i,_),t in LET.items() if i==z),'o':[{'v':x['v'],'n':NAAM[x['v']],'d':x['duur'],'w':x['woorden'],'a':b64(x['f'])} for x in o]})
wand=(ROOT/'httpdocs/zelfportret-opus-5-6-luisteraar/index.html').read_text()
font=re.search(r'@font-face\{font-family:Piazzolla;src:url\((data:font/woff2;base64,[^)]+)\)',wand)[1]
H=(P/'pagina.html').read_text().replace('__FONT__',font).replace('__RIJ__',json.dumps(rij,ensure_ascii=False).replace('</','<\\/')).replace('__BED__',b64('gemompel.mp3'))
(P/'luisterproef.html').write_text(H);print('luisterproef.html',len(H)//1000,'kB')
