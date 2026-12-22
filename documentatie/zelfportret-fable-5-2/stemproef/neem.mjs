// Neemt alle proefopnames op (kost ElevenLabs-tegoed): node --env-file=.env <dit bestand> <map stemproef>. Voor een losse zin: scripts/stem.mjs.
// De extra Japanse opname 02-v4d is los gemaakt: tekst '青。', eleven_v4, seed 11.
import fs from 'node:fs';
const D=process.argv[2];
const W=[['blue','en'],['κυάνεος','el'],['あお','ja'],['glas','cy'],['синий, голубой','ru'],['azul','es'],['blauw','nl'],['ultramarine','en'],['anil','pt'],['mavi','tr'],['the blues','en'],['out of the blue','en'],['blueprint','en'],['true blue','en'],['bleu','fr'],['blå','sv'],['κύανος','el']];
const X={1:'κυάνεος.',2:'青',3:'Glas.',9:'Mavi.',15:'Blå.',16:'κύανος.'};
const jobs=[];
W.forEach(([t,l],i)=>{jobs.push([i,'v4a','eleven_v4',t,l,11],[i,'v4b','eleven_v4',t,l,58],[i,'v3','eleven_v3',t,l,11]);if(l!=='cy')jobs.push([i,'v2','eleven_multilingual_v2',t,null,11]);if(X[i])jobs.push([i,'v4c','eleven_v4',X[i],l,102])});
let kost=0;const mf=[];
const doe=async([i,v,m,t,l,seed])=>{const f=`${String(i).padStart(2,'0')}-${v}.mp3`;const b={text:t,model_id:m,seed};if(l)b.language_code=l;
 const r=await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${process.env.ELEVENLABS_VOICE_ID}?output_format=mp3_44100_128`,{method:'POST',headers:{'xi-api-key':process.env.ELEVENLABS_API_KEY,'content-type':'application/json'},body:JSON.stringify(b)});
 if(!r.ok){console.log('FOUT',f,r.status,(await r.text()).slice(0,200));return}
 fs.writeFileSync(`${D}/ruw/${f}`,Buffer.from(await r.arrayBuffer()));kost+=+r.headers.get('character-cost')||0;mf.push({f,i,v,model:m,tekst:t,taal:l,seed})};
const q=[...jobs];await Promise.all([0,1,2].map(async()=>{while(q.length)await doe(q.shift())}));
mf.sort((a,b)=>a.f<b.f?-1:1);fs.writeFileSync(`${D}/opnames.json`,JSON.stringify(mf,null,1));console.log(mf.length,'van',jobs.length,'gelukt; kosten',kost);
