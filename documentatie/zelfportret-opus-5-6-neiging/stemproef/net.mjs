// Knipt de stilte van de opnames, maakt ze even luid (-20 dB waar gesproken wordt, piek tot -1,5) en zet ze in net/.
//   node documentatie/zelfportret-opus-5-6-neiging/stemproef/net.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const P = path.dirname(fileURLToPath(import.meta.url)), SR = 44100, uit = [], VAN = Object.fromEntries(JSON.parse(fs.readFileSync(P + '/opnames.json')).filter(o => o.van).map(o => [o.f, o.van]));
for (const f of fs.readdirSync(P + '/ruw').filter(f => f.endsWith('.mp3'))) {
  const b = execFileSync('ffmpeg', ['-v', 'error', '-nostdin', ...(VAN[f] ? ['-ss', String(VAN[f] - .15)] : []), '-i', `${P}/ruw/${f}`, '-ac', '1', '-ar', SR, '-f', 'f32le', '-'], { maxBuffer: 1e8 }), x = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  const H = 441, e = []; for (let i = 0; i + H <= x.length; i += H) { let s = 0; for (let j = 0; j < H; j++) s += x[i + j] ** 2; e.push(Math.sqrt(s / H)); }
  const top = Math.max(...e), op = e.map(v => v > top * .02), a = Math.max(0, op.indexOf(true) * H - SR * .12 | 0), z = Math.min(x.length, (op.lastIndexOf(true) + 1) * H + SR * .16 | 0), y = x.slice(a, z);
  const luid = e.filter(v => v > top * .15), rms = Math.sqrt(luid.reduce((s, v) => s + v * v, 0) / luid.length), piek = y.reduce((m, v) => Math.max(m, Math.abs(v)), 0), k = Math.min(.1 / rms, .84 / piek);
  const n = SR * .02 | 0, m = SR * .12 | 0; for (let i = 0; i < y.length; i++) y[i] *= k * Math.min(1, i / n, (y.length - i) / m);
  execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-y', '-f', 'f32le', '-ar', SR, '-ac', '1', '-i', '-', '-b:a', '64k', `${P}/net/${f}`], { input: Buffer.from(y.buffer) });
  uit.push(`${f} ${(y.length / SR).toFixed(2)} s, ${(20 * Math.log10(rms)).toFixed(0)} -> ${(20 * Math.log10(rms * k)).toFixed(0)} dB`);
}
console.log(uit.join('\n'));
