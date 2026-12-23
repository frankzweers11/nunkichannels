// Neemt de negen zinnen van de tocht op met de Stralingsbewust stem (documentatie/stemmen.md), met de tijd per letter erbij.
// Kost ElevenLabs-tegoed, dus alleen als Frank het vraagt. Wat er al is, wordt overgeslagen.
//   node --env-file=.env documentatie/zelfportret-opus-5-6-luisteraar/stemproef/neem.mjs [nl] [a,b,c] [zin,zin]
// De zinnen komen uit de wand zelf (<span class="halte">). Uit: ruw/<taal>-<zin>-<versie>.mp3 en .json (tijden).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const P = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(P, '../../..');
const [taal = 'nl', versies = 'a,b,c', welke] = process.argv.slice(2);
const { ELEVENLABS_API_KEY: sleutel, ELEVENLABS_VOICE_ID: stem } = process.env;
if (!sleutel || !stem) { console.error('draai met --env-file=.env'); process.exit(1); }
// a en b: de zin zoals hij er staat, twee keer. c: met een regieaanwijzing (die spreekt v4 niet uit).
const V = { a: { seed: 11, voor: '' }, b: { seed: 58, voor: '' }, c: { seed: 11, voor: '[quietly, unhurried] ' } };

const wand = fs.readFileSync(ROOT + '/httpdocs/zelfportret-opus-5-6-luisteraar/index.html', 'utf8');
const blok = wand.match(new RegExp(`id="?tekst-${taal}"?[^>]*>([\\s\\S]*?)</(?:div|section|article)>`))[1];
const kaal = (s) => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const zinnen = [...blok.matchAll(/<span class="halte">([\s\S]*?)<\/span>/g)].map((m) => kaal(m[1]));
if (zinnen.length !== 9) { console.error('verwacht negen zinnen, vond', zinnen.length); process.exit(1); }

let kost = 0;
for (const v of versies.split(',')) for (const [i, zin] of zinnen.entries()) {
  if (welke && !welke.split(',').includes(String(i + 1))) continue;
  const naam = `${P}/ruw/${taal}-${i + 1}-${v}`, { seed, voor } = V[v];
  if (fs.existsSync(naam + '.mp3')) continue;
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${stem}/with-timestamps?output_format=mp3_44100_128`, {
    method: 'POST', headers: { 'xi-api-key': sleutel, 'content-type': 'application/json' },
    body: JSON.stringify({ text: voor + zin, model_id: 'eleven_v4', language_code: taal, seed }),
  });
  if (!r.ok) { console.error('FOUT', i + 1, v, r.status, (await r.text()).slice(0, 300)); process.exit(1); }
  const j = await r.json(), al = j.alignment, k = Number(r.headers.get('character-cost')) || 0; kost += k;
  fs.writeFileSync(naam + '.mp3', Buffer.from(j.audio_base64, 'base64'));
  fs.writeFileSync(naam + '.json', JSON.stringify({ zin: i + 1, versie: v, tekst: zin, voor, model: 'eleven_v4', taal, seed, tijden: al }));
  console.log(`${taal}-${i + 1}-${v}: ${k} tekens, tijden ${al ? al.characters.length + ' letters, tot ' + al.character_end_times_seconds.at(-1).toFixed(2) + ' s' : 'GEEN'}`);
}
console.log('samen', kost, 'tekens');
