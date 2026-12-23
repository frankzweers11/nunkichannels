// Rekent de antwoorden van het veld uit (kost niets): node documentatie/zelfportret-opus-5-6-neiging/stemproef/antwoord.mjs
// Uit: net/<taal>-<zin>-w1.mp3 (fluistering), -w2 (ertussenin), -w3 (vooral wind)
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { zeg, ZINNEN, APART } from './windstem.mjs';
const P = path.dirname(fileURLToPath(import.meta.url)) + '/net/', doe = promisify(execFile), W = { w1: .06, w2: .45, w3: .95 };
fs.mkdirSync(P, { recursive: true });
await Promise.all(Object.entries(ZINNEN).flatMap(([taal, Z]) => Object.entries(Z).flatMap(([id, k], i) => Object.entries(W).map(async ([v, w]) => {
  const r = zeg(k, { w, seed: 5 + i * 3, ...APART[`${taal}-${id}`] }), n = r.L.length, b = Buffer.alloc(44 + n * 4);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(r.sr, 24); b.writeUInt32LE(r.sr * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  for (let j = 0; j < n; j++) { b.writeInt16LE(Math.round(r.L[j] * 32767), 44 + j * 4); b.writeInt16LE(Math.round(r.R[j] * 32767), 46 + j * 4); }
  const f = `${P}${taal}-${id}-${v}`; fs.writeFileSync(f + '.wav', b); await doe('ffmpeg', ['-v', 'error', '-nostdin', '-y', '-i', f + '.wav', '-b:a', '80k', f + '.mp3']); fs.unlinkSync(f + '.wav');
}))));
console.log(fs.readdirSync(P).filter(f => /-w\d/.test(f)).length, 'antwoorden');
