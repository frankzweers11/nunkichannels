// Zet de gekozen opnames (keuze.json) klaar voor de wand: node documentatie/zelfportret-opus-5-6-neiging/stemproef/zet-in.mjs
// Uit: scripts/stem/zelfportret-opus-5-6-neiging.json. Daarna python3 scripts/build.py.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const P = path.dirname(fileURLToPath(import.meta.url)), K = JSON.parse(fs.readFileSync(P + '/keuze.json')), uit = {};
K.en.nijg = K.nl.nijg; // ook op de Engelse pagina klinkt het in het Nederlands
for (const t of ['nl', 'en']) uit[t] = Object.fromEntries(Object.entries(K[t]).map(([id, v]) => [id, fs.readFileSync(`${P}/net/${id === 'nijg' ? 'nl' : t}-${id}-${v}.mp3`).toString('base64')]));
const f = P + '/../../../scripts/stem/zelfportret-opus-5-6-neiging.json'; fs.writeFileSync(f, JSON.stringify(uit)); console.log(fs.statSync(f).size, 'bytes');
