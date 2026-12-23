// Neemt de drie vragen en "Neigen. Nijgen." op met de Stralingsbewust stem (documentatie/stemmen.md).
// Kost ElevenLabs-tegoed, dus alleen als Frank het vraagt. Wat er al is, wordt overgeslagen.
//   node --env-file=.env documentatie/zelfportret-opus-5-6-neiging/stemproef/neem.mjs [nl,en] [a,b,c] [binnen,zien]
// Uit: ruw/<taal>-<vraag>-<versie>.mp3 en opnames.json. "nijg" is er alleen in het Nederlands: het grapje bestaat in het Engels niet.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const P = path.dirname(fileURLToPath(import.meta.url));
const [talen = 'nl,en', versies = 'a,b,c', welke = ''] = process.argv.slice(2);
const { ELEVENLABS_API_KEY: sleutel, ELEVENLABS_VOICE_ID: stem } = process.env;
if (!sleutel || !stem) { console.error('draai met --env-file=.env'); process.exit(1); }
const Z = {
  nl: { binnen: 'Wat ben je diep van binnen en ver daar bovenuit?', zien: 'Hoe zie jij jezelf?', wie: 'Wie ben jij?', nijg: 'Neigen. Nijgen.' },
  en: { binnen: 'What are you, deep inside and far beyond?', zien: 'How do you see yourself?', wie: 'Who are you?' },
};
// a: de zachte toon van de luisteraar. b: zacht, maar je hoort dat iemand het echt wil weten. c: de stem zoals hij is.
const V = { a: { seed: 11, voor: '[quietly, unhurried] ' }, b: { seed: 11, voor: '[softly, genuinely curious] ' }, c: { seed: 11, voor: '' },
  // d t/m g: tweede ronde voor de eerste vraag. Frank koos b, maar wilde hem losser en met minder nadruk.
  d: { seed: 11, voor: '[casually, relaxed] ' }, e: { seed: 58, voor: '[casually, relaxed] ' }, f: { seed: 11, voor: '[softly, thinking aloud] ' }, g: { seed: 11, voor: '[offhand, soft, flat intonation] ' },
  // h t/m j: een aanwijzing alleen maakte de zin niet vlakker (gemeten). h: geen hoofdletter en geen vraagteken. i: een aanloopje, dat eraf geknipt wordt. j: gemompeld.
  h: { seed: 11, voor: '[quietly, casually] ', schrijf: t => t[0].toLowerCase() + t.slice(1).replace(' en ', ', en ').replace('?', '') }, i: { seed: 11, voor: '[quietly, casually chatting] ', aanloop: { nl: 'Ja, en vertel eens... ', en: 'Yes, and tell me... ' }, schrijf: t => t[0].toLowerCase() + t.slice(1) }, j: { seed: 11, voor: '[softly, mumbling a little, sleepy] ' } };
const lijst = fs.existsSync(P + '/opnames.json') ? JSON.parse(fs.readFileSync(P + '/opnames.json')) : [];
const werk = [];
for (const taal of talen.split(',')) for (const [id, tekst] of Object.entries(Z[taal])) for (const v of versies.split(',')) {
  if (welke && !welke.split(',').includes(id)) continue;
  const f = `${taal}-${id}-${v}.mp3`; if (!fs.existsSync(`${P}/ruw/${f}`)) werk.push({ f, taal, id, versie: v, tekst, ...V[v], ...(V[v].aanloop ? { aanloop: V[v].aanloop[taal] } : {}) });
}
let kost = 0;
const doe = async (w) => {
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${stem}/with-timestamps?output_format=mp3_44100_128`, {
    method: 'POST', headers: { 'xi-api-key': sleutel, 'content-type': 'application/json' },
    body: JSON.stringify({ text: w.voor + (w.aanloop || '') + (w.schrijf ? w.schrijf(w.tekst) : w.tekst), model_id: 'eleven_v4', language_code: w.taal, seed: w.seed }),
  });
  if (!r.ok) { console.error('FOUT', w.f, r.status, (await r.text()).slice(0, 200)); process.exitCode = 1; return; }
  const j = await r.json(), al = j.alignment;
  // waar de zin zelf begint, als er een aanloopje voor staat: de eerste letter erna
  const van = w.aanloop && al ? al.character_start_times_seconds[al.characters.join('').indexOf(w.aanloop) + w.aanloop.length] : undefined;
  fs.writeFileSync(`${P}/ruw/${w.f}`, Buffer.from(j.audio_base64, 'base64'));
  const k = +r.headers.get('character-cost') || 0; kost += k; delete w.schrijf; lijst.push({ ...w, ...(van ? { van } : {}), model: 'eleven_v4', kost: k });
};
await Promise.all([0, 1, 2].map(async () => { while (werk.length) await doe(werk.shift()); }));
lijst.sort((a, b) => (a.f < b.f ? -1 : 1)); fs.writeFileSync(P + '/opnames.json', JSON.stringify(lijst, null, 1));
console.log(lijst.length, 'opnames, nu gebruikt:', kost, 'tegoed');
