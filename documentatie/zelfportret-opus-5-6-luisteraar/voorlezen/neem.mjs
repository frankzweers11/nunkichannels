// Neemt de hele lijn op met de Stralingsbewust stem, in de zachte versie die Frank koos (../stemproef, c).
// Kost ElevenLabs-tegoed (een half per teken, een hele taal ongeveer 9.000), dus alleen als Frank het vraagt.
//   node --env-file=.env documentatie/zelfportret-opus-5-6-luisteraar/voorlezen/neem.mjs nl            # wat er nog niet is
//   … neem.mjs nl --toon                                                                               # alleen de verdeling, gratis
//   … neem.mjs nl 05-03,07-01 [seed]                                                                   # deze (opnieuw)
//   … neem.mjs nl 07.2,07.5-6 [seed]                                                                   # losse zinnen (vanaf 0), voor wie te luid was
// De tekst komt uit de wand zelf. v4 houdt de zachte stem ongeveer honderd letters vol en valt dan terug op zijn gewone,
// 5 dB luidere stem, ook als de aanwijzing in de tekst terugkomt. Daarom korte stukjes van hele zinnen, elk met de
// aanwijzing vooraan; net.py zet ze per alinea aan elkaar. De negen zinnen van de tocht zijn er al en worden hergebruikt.
// Alinea 0 is de vraag van Frank, die zegt de stem niet. Uit: ruw/<taal>-<alinea>-<deel>.mp3 en .json (tekst, tijd per letter).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const P = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(P, '../../..');
const [taal = 'nl', welke, seed0] = process.argv.slice(2), toon = welke === '--toon', seed = Number(seed0) || 11;
const VOOR = '[quietly, unhurried] ', MAX = 118;

const wand = fs.readFileSync(ROOT + '/httpdocs/zelfportret-opus-5-6-luisteraar/index.html', 'utf8');
const blok = wand.match(new RegExp(`id="?tekst-${taal}"?[^>]*>([\\s\\S]*?)</(?:div|section|article)>`))[1];
const kaal = (s) => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const alineas = [...blok.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => ({ t: kaal(m[1]), halte: (m[1].match(/<span class="halte">([\s\S]*?)<\/span>/) || [])[1] }));
if (alineas.length !== 32) { console.error('verwacht 32 alinea\'s, vond', alineas.length); process.exit(1); }

const zinnen = (t) => t.split(/(?<=[.?!]) (?=[^\p{Ll}\s])/u);
// zinnen bij elkaar tot MAX letters, met zo min mogelijk stukjes en die zo gelijk mogelijk
function groepen(t) {
  const z = zinnen(t), N = z.length, best = [[0, 0, -1]];
  for (let b = 1; b <= N; b++) for (let a = b - 1; a >= 0; a--) {
    const l = z.slice(a, b).join(' ').length; if (l > MAX && b - a > 1) break;
    const n = best[a][0] + 1, k = best[a][1] + (MAX - Math.min(l, MAX)) ** 2;
    if (!best[b] || n < best[b][0] || (n === best[b][0] && k < best[b][1])) best[b] = [n, k, a];
  }
  const uit = []; for (let b = N; b > 0; b = best[b][2]) uit.unshift(z.slice(best[b][2], b).join(' ')); return uit;
}
const delen = []; let halteNr = 0;
alineas.forEach(({ t, halte }, nr) => {
  if (!nr) return;
  const h = halte && kaal(halte), i = h ? t.indexOf(h) : -1, lijst = [];
  if (h) { const voor = t.slice(0, i).trim(), na = t.slice(i + h.length).trim(); halteNr++; if (voor) lijst.push(...groepen(voor)); lijst.push({ h, k: halteNr }); if (na) lijst.push(...groepen(na)); } else lijst.push(...groepen(t));
  let van = 0;
  lijst.forEach((s, d) => { const tekst = s.h || s; van = t.indexOf(tekst, van); delen.push({ naam: `${String(nr).padStart(2, '0')}-${String(d + 1).padStart(2, '0')}`, nr, van, tekst, halte: s.k }); van += tekst.length; });
});
fs.writeFileSync(`${P}/delen-${taal}.json`, '[\n' + delen.map((d) => JSON.stringify(d)).join(',\n') + '\n]\n');
const nieuw = delen.filter((d) => !d.halte);
if (welke && welke.includes('.')) {
  nieuw.length = 0;
  for (const w of welke.split(',')) { const [nr, z] = w.split('.'), [a, b = a] = z.split('-').map(Number), t = zinnen(alineas[Number(nr)].t).slice(a, b + 1).join(' '); nieuw.push({ naam: `${nr}-z${String(a).padStart(2, '0')}${seed === 11 ? '' : 's' + seed}`, nr: Number(nr), tekst: t }); }
}
if (toon) { for (const d of delen) console.log(d.naam, String(d.tekst.length).padStart(3), d.halte ? '(tocht ' + d.halte + ')' : '', d.tekst.slice(0, 34), '…', d.tekst.slice(-24)); console.log(delen.length, 'delen, waarvan', nieuw.length, 'nieuw; tegoed ongeveer', Math.round(nieuw.reduce((a, d) => a + d.tekst.length + VOOR.length, 0) / 2)); process.exit(0); }

const { ELEVENLABS_API_KEY: sleutel, ELEVENLABS_VOICE_ID: stem } = process.env;
if (!sleutel || !stem) { console.error('draai met --env-file=.env'); process.exit(1); }
const rij = nieuw.filter((d) => welke && !welke.includes('.') ? welke.split(',').some((w) => d.naam === w || d.naam.startsWith(w + '-')) : !fs.existsSync(`${P}/ruw/${taal}-${d.naam}.mp3`)); let kost = 0, stop = false;
async function neem(d) {
  for (let poging = 1; !stop; poging++) {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${stem}/with-timestamps?output_format=mp3_44100_128`, {
      method: 'POST', headers: { 'xi-api-key': sleutel, 'content-type': 'application/json' },
      body: JSON.stringify({ text: VOOR + d.tekst, model_id: 'eleven_v4', language_code: taal, seed }),
    });
    if ((r.status === 429 || r.status >= 500) && poging < 5) { await new Promise((k) => setTimeout(k, 3000 * poging)); continue; }
    if (!r.ok) { stop = true; process.exitCode = 1; console.error('FOUT', d.naam, r.status, (await r.text()).slice(0, 300)); return; }
    const j = await r.json(), al = j.alignment, k = Number(r.headers.get('character-cost')) || 0, naam = `${P}/ruw/${taal}-${d.naam}`; kost += k;
    fs.writeFileSync(naam + '.mp3', Buffer.from(j.audio_base64, 'base64'));
    fs.writeFileSync(naam + '.json', JSON.stringify({ zin: d.naam, versie: 'c', tekst: d.tekst, voor: VOOR, model: 'eleven_v4', taal, seed, tijden: al }));
    console.log(`${taal}-${d.naam}: ${d.tekst.length} letters, ${k} tegoed, ${al.character_end_times_seconds.at(-1).toFixed(1)} s`); return;
  }
}
await Promise.all([0, 1, 2, 3].map(async () => { while (rij.length && !stop) await neem(rij.shift()); }));
console.log('samen', kost, 'tegoed');
