// Kijkt de steden na tegen /usr/share/zoneinfo/zone.tab (ISO 6709, op de boogminuut) en pi tegen een berekening.
import fs from 'node:fs';
import { CITIES } from './uit-het-hoofd-1.mjs';
import { PI } from './uit-het-hoofd-3.mjs';
const R = 6371, rad = Math.PI / 180;
export const km = (a, b, c, d) => { const x = Math.sin((c - a) * rad / 2), y = Math.sin((d - b) * rad / 2); return 2 * R * Math.asin(Math.sqrt(x * x + Math.cos(a * rad) * Math.cos(c * rad) * y * y)); };
const ref = {};
for (const l of fs.readFileSync('/usr/share/zoneinfo/zone.tab', 'utf8').split('\n')) {
  if (!l || l[0] === '#') continue; const [cc, co, tz] = l.split('\t');
  const m = co.match(/^([+-]\d+)([+-]\d+)$/); const p = s => { const g = s[0] === '-' ? -1 : 1, d = s.slice(1); const n = d.length >= 6 ? 4 + (d.length - 6) : d.length - 2; return d.length <= 5 ? g * (+d.slice(0, -2) + +d.slice(-2) / 60) : g * (+d.slice(0, -4) + +d.slice(-4, -2) / 60 + +d.slice(-2) / 3600); };
  ref[tz] = { cc, lat: p(m[1]), lon: p(m[2]) };
}
export const rows = CITIES.trim().split('\n').map(l => { const [n, la, lo, e] = l.split(' '); const r = ref[n]; if (!r) { console.log('geen ref', n); return null; }
  let dlon = +lo - r.lon; if (dlon > 180) dlon -= 360; if (dlon < -180) dlon += 360;
  return { n, cc: r.cc, lat: +la, lon: +lo, rlat: r.lat, rlon: r.lon, est: +e, d: km(+la, +lo, r.lat, r.lon), dx: dlon * Math.cos(r.lat * rad) * 111.32, dy: (+la - r.lat) * 110.57 }; }).filter(Boolean);
if (process.argv[1].endsWith('nakijken-steden.mjs')) {
  const s = [...rows].sort((a, b) => a.d - b.d), q = p => s[Math.floor((s.length - 1) * p)].d.toFixed(1);
  console.log('steden', rows.length, 'mediaan', q(.5), 'p75', q(.75), 'p90', q(.9), 'max', q(1), 'gem', (rows.reduce((a, r) => a + r.d, 0) / rows.length).toFixed(1));
  console.log('grootste', s.slice(-45).reverse().map(r => `${r.n} ${r.d.toFixed(0)} (dacht ${r.est}) [${r.lat},${r.lon} / ${r.rlat.toFixed(2)},${r.rlon.toFixed(2)}]`).join('\n'));
  const by = {}; for (const r of rows) { const k = r.n.split('/')[0]; (by[k] ||= []).push(r); }
  for (const k in by) { const a = by[k].map(r => r.d).sort((x, y) => x - y); console.log(k, a.length, 'med', a[a.length >> 1].toFixed(1), 'gem', (a.reduce((x, y) => x + y) / a.length).toFixed(1), 'dacht', (by[k].reduce((x, r) => x + r.est, 0) / a.length).toFixed(1)); }
  console.log('binnen eigen schatting', rows.filter(r => r.d <= r.est).length, 'gem dx', (rows.reduce((a, r) => a + r.dx, 0) / rows.length).toFixed(2), 'dy', (rows.reduce((a, r) => a + r.dy, 0) / rows.length).toFixed(2));
  // pi met Machin, BigInt
  const mem = PI.replace(/\s/g, ''), N = mem.length, S = 10n ** BigInt(N + 20);
  const at = x => { let t = S / BigInt(x), s = t, n = 3n, sg = -1n; const x2 = BigInt(x * x); while (t) { t /= x2; s += sg * (t / n); sg = -sg; n += 2n; } return s; };
  const pi = (4n * (4n * at(5) - at(239))).toString().slice(1, N + 1);
  let i = 0; while (i < N && mem[i] === pi[i]) i++;
  console.log('pi cijfers', N, 'eerste fout op', i < N ? i + 1 : 'geen', 'mem', mem.slice(i - 10, i + 30), 'echt', pi.slice(i - 10, i + 30));
  let bad = 0; const at2 = []; for (let j = 0; j < N; j++) if (mem[j] !== pi[j]) { bad++; if (at2.length < 40) at2.push(j + 1); } console.log('verschillende posities', bad, at2.join(','));
}
