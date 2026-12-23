// Neemt 26 s van het gemompel van de wand op (berekend, kost niets), als ondergrond voor de luisterpagina.
//   node documentatie/zelfportret-opus-5-6-luisteraar/stemproef/gemompel.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { webkit } from 'playwright-core';
const P = path.dirname(fileURLToPath(import.meta.url)), wav = P + '/net/gemompel.wav', mp3 = P + '/net/gemompel.mp3';
const b = await webkit.launch(), p = await (await b.newContext({ ignoreHTTPSErrors: true })).newPage();
await p.goto('https://nunkichannels.test/zelfportret-opus-5-6-luisteraar/?lang=nl');
await p.waitForFunction(() => window.__luister && window.__luister.th(1) > 0, null, { timeout: 20000 });
const s = await p.evaluate(async () => {
  const r = await window.__luister.offline(27, () => ({ dicht: 0 })), L = r.getChannelData(0), R = r.getChannelData(1), van = 44100, n = L.length - van, u = new Uint8Array(n * 4), d = new DataView(u.buffer);
  for (let i = 0; i < n; i++) { d.setInt16(i * 4, Math.max(-1, Math.min(1, L[van + i])) * 32767, true); d.setInt16(i * 4 + 2, Math.max(-1, Math.min(1, R[van + i])) * 32767, true); }
  let t = ''; for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(t);
});
await b.close();
const pcm = Buffer.from(s, 'base64'), h = Buffer.alloc(44);
h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(44100, 24); h.writeUInt32LE(176400, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
fs.writeFileSync(wav, Buffer.concat([h, pcm]));
execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-y', '-i', wav, '-b:a', '64k', mp3]); fs.unlinkSync(wav);
console.log('gemompel.mp3', fs.statSync(mp3).size, 'bytes');
