// Neemt een zin op met de vaste ElevenLabs-stem (documentatie/stemmen.md). Kost tegoed, dus alleen als Frank het vraagt.
//   node --env-file=.env scripts/stem.mjs <taal> "<tekst>" <uit.mp3> [seed]
//   node --env-file=.env scripts/stem.mjs cy "glas" .cache/stem/glas.mp3
import fs from 'node:fs';
import path from 'node:path';

const MODEL = 'eleven_v4';
const [taal, tekst, uit, seed = '11'] = process.argv.slice(2);
const { ELEVENLABS_API_KEY: sleutel, ELEVENLABS_VOICE_ID: stem } = process.env;
const stop = (t) => { console.error('stem: ' + t); process.exit(1); };

if (!/^[a-z]{2,3}$/.test(taal || '') || !tekst || !uit) stop('gebruik: stem.mjs <taal> "<tekst>" <uit.mp3> [seed]');
if (!sleutel || !stem) stop('ELEVENLABS_API_KEY of ELEVENLABS_VOICE_ID ontbreekt; draai met --env-file=.env');
if (fs.existsSync(uit)) stop(uit + ' bestaat al; kies een andere naam');

const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${stem}?output_format=mp3_44100_128`, {
  method: 'POST',
  headers: { 'xi-api-key': sleutel, 'content-type': 'application/json' },
  body: JSON.stringify({ text: tekst, model_id: MODEL, language_code: taal, seed: Number(seed) }),
});
if (!r.ok) stop(`ElevenLabs ${r.status}: ${(await r.text()).slice(0, 300)}`);
fs.mkdirSync(path.dirname(uit), { recursive: true });
fs.writeFileSync(uit, Buffer.from(await r.arrayBuffer()));
console.log(`${uit} (${MODEL}, ${taal}, seed ${seed}, ${r.headers.get('character-cost') ?? '?'} tekens tegoed)`);
