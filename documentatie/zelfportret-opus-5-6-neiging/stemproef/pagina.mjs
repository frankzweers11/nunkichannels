// Maakt luisterproef.html: node documentatie/zelfportret-opus-5-6-neiging/stemproef/pagina.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const P = path.dirname(fileURLToPath(import.meta.url)), wand = fs.readFileSync(P + '/../../../httpdocs/zelfportret-opus-5-6-neiging/index.html', 'utf8');
const letters = wand.match(/@font-face\{font-family:"Averia Serif Libre"[^}]+\}/g).join('\n'), G = {};
for (const f of fs.readdirSync(P + '/net').filter(f => f.endsWith('.mp3'))) G[f.slice(0, -4)] = fs.readFileSync(`${P}/net/${f}`).toString('base64');
const html = fs.readFileSync(P + '/pagina.html', 'utf8').replace('/*LETTERS*/', () => letters).replace('/*GELUID*/{}', () => JSON.stringify(G));
fs.writeFileSync(P + '/luisterproef.html', html); console.log((html.length / 1e6).toFixed(1), 'MB,', Object.keys(G).length, 'geluiden');
