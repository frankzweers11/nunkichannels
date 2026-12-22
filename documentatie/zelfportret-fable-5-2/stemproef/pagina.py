import json,base64,sys
D=sys.argv[1]
mf=json.load(open(D+'/opnames.json'))
W=[('blue','Engels'),('κυάνεος','Grieks'),('青','Japans, ao'),('glas','Welsh, met een lange a'),('синий · голубой','Russisch, siniej, goloeboj'),('azul','Spaans'),('blauw','Nederlands'),('ultramarine','Engels'),('anil','Portugees'),('mavi','Turks'),('the blues','Engels'),('out of the blue','Engels'),('blueprint','Engels'),('true blue','Engels'),('bleu','Frans'),('blå','Zweeds, klinkt als "blo"'),('kyanos','Grieks')]
N={'v4a':'v4, eerste','v4b':'v4, tweede','v4c':'v4, anders gespeld','v4d':'v4, met punt','v3':'v3','v2':'v2, als 6gmatrix'}
O=['v4a','v4b','v4c','v4d','v3','v2']
rows=[]
for i,(w,l) in enumerate(W):
    ts=sorted([m for m in mf if m['i']==i],key=lambda m:O.index(m['v']))
    rows.append({'w':w,'l':l,'t':[{'v':m['v'],'n':N[m['v']],'a':base64.b64encode(open(f"{D}/net/{m['f']}",'rb').read()).decode()} for m in ts]})
H='''<!DOCTYPE html><html lang="nl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Luisterproef: woorden voor blauw</title>
<style>:root{color-scheme:dark}body{margin:0;background:#0f2a57;color:#f3eee0;font:17px/1.5 Georgia,serif;padding:32px 20px 140px}main{max-width:860px;margin:auto}h1{font-size:30px;font-weight:400;margin:0 0 6px}p{margin:0 0 18px;max-width:62ch}
.r{display:grid;grid-template-columns:230px 1fr;gap:12px;padding:14px 0;border-top:1px solid #ffffff2e;align-items:center}.w{font-style:italic;font-size:26px;line-height:1.2}.l{font-size:14px;color:#c9d3e6}.t{display:flex;flex-wrap:wrap;gap:8px}
button{font:15px Georgia,serif;color:inherit;background:#ffffff14;border:1px solid #ffffff4d;border-radius:20px;padding:9px 14px;cursor:pointer}button:hover{background:#ffffff26}button:focus-visible{outline:2px solid #fff;outline-offset:2px}button.k{background:#f3eee0;color:#0f2a57}button.s{box-shadow:0 0 0 3px #8fb4f0}
.b{position:fixed;left:0;right:0;bottom:0;background:#0a1d40;border-top:1px solid #ffffff33;padding:12px 20px}.b div{max-width:860px;margin:auto;display:flex;flex-wrap:wrap;gap:12px;align-items:center}#uit{width:100%;box-sizing:border-box;background:#0f2a57;color:inherit;border:1px solid #ffffff4d;padding:8px;font:14px monospace}
@media(max-width:640px){.r{grid-template-columns:1fr}}</style>
<main><h1>Zeventien woorden voor blauw</h1><p>Klik op een opname om die te horen. De laatste die je bij een woord aanklikt, is je keuze. Met galm hoor je ongeveer hoe het in de diepte van de wand kan klinken.</p><section id="rs"></section></main>
<div class="b"><div><button id="alles">Speel mijn keuzes af</button><label><input type="checkbox" id="galm"> met galm</label><button id="kop">Kopieer mijn keuzes</button><input id="uit" readonly aria-label="Mijn keuzes"></div></div>
<script>const R=__R__;let ac,rev;const K=R.map(()=>0),B=[],buf={};let src;
function ctx(){if(!ac){ac=new(window.AudioContext||webkitAudioContext)();rev=ac.createConvolver();const n=ac.sampleRate*2.6|0,b=ac.createBuffer(2,n,ac.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);let y=0;for(let i=0;i<n;i++){y+=.25*((Math.random()*2-1)-y);d[i]=y*Math.pow(1-i/n,3)}}rev.buffer=b;const g=ac.createGain();g.gain.value=.7;rev.connect(g);g.connect(ac.destination)}ac.resume();return ac}
async function get(i,j){const k=i+'-'+j;if(!buf[k]){const s=atob(R[i].t[j].a),u=new Uint8Array(s.length);for(let n=0;n<s.length;n++)u[n]=s.charCodeAt(n);buf[k]=await new Promise((a,b)=>ctx().decodeAudioData(u.buffer,a,b))}return buf[k]}
let beurt=0;async function play(i,j){const c=ctx(),b=await get(i,j);if(src)try{src.stop()}catch(e){}src=c.createBufferSource();src.buffer=b;src.connect(c.destination);if(galm.checked)src.connect(rev);src.start();document.querySelectorAll('.s').forEach(x=>x.classList.remove('s'));const e=B[i][j];e.classList.add('s');setTimeout(()=>e.classList.remove('s'),b.duration*1000);window.__laatst={i,j,duur:b.duration};return b.duration}
function toon(){R.forEach((r,i)=>B[i].forEach((e,j)=>{e.classList.toggle('k',K[i]===j);e.setAttribute('aria-pressed',K[i]===j)}));uit.value=R.map((r,i)=>r.w+': '+r.t[K[i]].v).join(', ')}
R.forEach((r,i)=>{const d=document.createElement('div');d.className='r';d.innerHTML='<div><div class="w">'+r.w+'</div><div class="l">'+r.l+'</div></div><div class="t"></div>';B[i]=r.t.map((t,j)=>{const e=document.createElement('button');e.textContent=t.n;e.onclick=()=>{beurt++;K[i]=j;toon();play(i,j)};d.lastChild.append(e);return e});rs.append(d)});toon();
alles.onclick=async()=>{const b=++beurt;for(let i=0;i<R.length;i++){if(b!==beurt)return;const s=await play(i,K[i]);await new Promise(q=>setTimeout(q,s*1000+(galm.checked?1100:600)))}};
kop.onclick=async()=>{uit.select();try{await navigator.clipboard.writeText(uit.value)}catch(e){document.execCommand('copy')}kop.textContent='Gekopieerd';setTimeout(()=>kop.textContent='Kopieer mijn keuzes',1500)};
</script></html>'''
open(D+'/luisterproef.html','w').write(H.replace('__R__',json.dumps(rows,ensure_ascii=False)))
