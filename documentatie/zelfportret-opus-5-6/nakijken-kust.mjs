// Kijkt de kustlijnen na tegen Natural Earth 1:10m (world-atlas countries-10m.json, pad als argument).
import fs from 'node:fs';
import { LAND, LAKES, NL } from './uit-het-hoofd-2.mjs';
import { NLCITIES } from './uit-het-hoofd-1.mjs';
import { rows, km } from './nakijken-steden.mjs';
const rad = Math.PI / 180, topo = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const { scale: [sx, sy], translate: [tx, ty] } = topo.transform;
const arcs = topo.arcs.map(a => { let x = 0, y = 0; return a.map(p => [(x += p[0]) * sx + tx, (y += p[1]) * sy + ty]); });
const ring = r => { const o = []; for (const i of r) { const a = i < 0 ? [...arcs[~i]].reverse() : arcs[i]; for (let k = o.length ? 1 : 0; k < a.length; k++) o.push(a[k]); } return o; };
const polys = g => (g.type === 'Polygon' ? [g.arcs] : g.arcs).map(p => p.map(ring));
export const TRUE = polys(topo.objects.land.geometries[0]);
export const NLT = polys(topo.objects.countries.geometries.find(g => g.id === '528'));
export const parse = s => s.trim().split(/\s+/).map(p => p.split(',').map(Number));
export const area = r => { let a = 0, m = 0; for (const p of r) m += p[1]; const c = Math.cos(m / r.length * rad); for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] - r[i][0]) * (r[j][1] + r[i][1]); return Math.abs(a / 2) * c * 111.2 * 111.2; };
const inR = (x, y, r) => { let q = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) q = !q; return q; };
const box = r => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of r) { a = Math.min(a, p[0]); c = Math.max(c, p[0]); b = Math.min(b, p[1]); d = Math.max(d, p[1]); } return [a, b, c, d]; };
const TB = TRUE.map(p => ({ p, b: box(p[0]), a: area(p[0]) }));
export const onLand = (x, y) => { for (const t of TB) if (x >= t.b[0] && x <= t.b[2] && y >= t.b[1] && y <= t.b[3] && inR(x, y, t.p[0])) { let h = false; for (let i = 1; i < t.p.length; i++) if (inR(x, y, t.p[i])) h = true; if (!h) return true; } return false; };
export const MINE = Object.entries(LAND).map(([n, s]) => ({ n, r: parse(s) })), LK = Object.entries(LAKES).map(([n, s]) => ({ n, r: parse(s) }));
export const onMine = (x, y) => { let q = false; for (const m of MINE) if (inR(x, y, m.r) || inR(x + 360, y, m.r)) q = true; for (const m of LK) if (inR(x, y, m.r)) q = false; return q; };
// ware kustpunten in een raster van 2 graden
const G = {}, key = (x, y) => Math.floor((x + 180) / 2) + ',' + Math.floor((y + 90) / 2);
for (const p of TRUE) for (const r of p) for (let i = 1; i < r.length; i++) { const [a, b] = [r[i - 1], r[i]], L = Math.hypot((b[0] - a[0]) * Math.cos(a[1] * rad), b[1] - a[1]); if (Math.abs(a[0]) > 179.9 && Math.abs(b[0]) > 179.9) continue; const n = Math.max(1, Math.ceil(L / .05)); for (let k = 0; k < n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n; (G[key(x, y)] ||= []).push([x, y]); } }
export const near = (x, y) => { if (x > 180) x -= 360; let best = null, bd = 1e9; const cx = Math.floor((x + 180) / 2), cy = Math.floor((y + 90) / 2), w = Math.min(60, Math.ceil(2 / Math.cos(y * rad))); for (let i = -w; i <= w; i++) for (let j = -2; j <= 2; j++) { const c = G[((cx + i + 180) % 180) + ',' + (cy + j)]; if (c) for (const p of c) { const d = km(y, x, p[1], p[0]); if (d < bd) { bd = d; best = p; } } } return [best, bd]; };
if (process.argv[1].endsWith('nakijken-kust.mjs')) {
  console.log('kaspische zee in land?', onLand(51, 42), 'mijn punten', MINE.reduce((a, m) => a + m.r.length, 0), 'ringen', MINE.length, 'echte punten', TRUE.reduce((a, p) => a + p.reduce((b, r) => b + r.length, 0), 0));
  const all = [], vert = [];
  for (const m of MINE) { const ds = []; for (let i = 0; i < m.r.length; i++) { if (m.n === 'antarctica' && Math.abs(m.r[i][0]) === 180) continue; const v = near(m.r[i][0], m.r[i][1])[1]; vert.push(v); if (i) { const a = m.r[i - 1], b = m.r[i], L = km(a[1], a[0], b[1], b[0]), n = Math.max(1, Math.round(L / 40)); for (let k = 0; k < n; k++) { const d = near(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n)[1]; all.push(d); ds.push(d); } } } m.avg = ds.reduce((a, b) => a + b, 0) / ds.length; m.max = Math.max(...ds); }
  const st = a => { const s = [...a].sort((x, y) => x - y); return `n ${s.length} mediaan ${s[s.length >> 1].toFixed(0)} gem ${(s.reduce((x, y) => x + y) / s.length).toFixed(0)} p90 ${s[Math.floor(s.length * .9)].toFixed(0)} max ${s[s.length - 1].toFixed(0)}`; };
  console.log('langs de lijn', st(all)); console.log('op de punten', st(vert));
  console.log(MINE.sort((a, b) => b.avg - a.avg).map(m => `${m.n} ${m.avg.toFixed(0)}/${m.max.toFixed(0)}`).join('  '));
  let I = 0, U = 0, TA = 0, MA = 0; for (let y = -89.75; y < 90; y += .5) for (let x = -179.75; x < 180; x += .5) { const w = Math.cos(y * rad), t = onLand(x, y), m = onMine(x, y); if (t) TA += w; if (m) MA += w; if (t && m) I += w; if (t || m) U += w; }
  console.log('overlap', (I / U * 100).toFixed(1) + '%', 'land echt/mijn', (MA / TA).toFixed(3), 'deel van het echte land dat ik heb', (I / TA * 100).toFixed(1));
  const miss = TB.filter(t => { const [a, b, c, d] = t.b; let n = 0, h = 0; for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { const x = a + (c - a) * (i + .5) / 12, y = b + (d - b) * (j + .5) / 12; if (inR(x, y, t.p[0])) { n++; if (onMine(x, y)) h++; } } return n && h === 0; }).sort((a, b) => b.a - a.a);
  console.log('gemiste eilanden', miss.length, 'grootste', miss.slice(0, 25).map(t => `${((t.b[0] + t.b[2]) / 2).toFixed(1)},${((t.b[1] + t.b[3]) / 2).toFixed(1)}:${Math.round(t.a)}km2`).join(' '), 'samen', Math.round(miss.reduce((a, t) => a + t.a, 0)));
  const wet = rows.filter(r => !onMine(r.lon, r.lat)); const reallyDry = wet.filter(r => onLand(r.rlon, r.rlat));
  console.log('steden in mijn zee', wet.length, 'waarvan volgens de echte kaart op land', reallyDry.length, wet.map(r => r.n.split('/').pop()).join(' '));
  const nr = []; { const g = []; for (const p of NLT) for (const r of p) if (r.some(q => q[0] > 0 && q[1] > 50)) for (let i = 1; i < r.length; i++) for (let k = 0; k < 6; k++) g.push([r[i - 1][0] + (r[i][0] - r[i - 1][0]) * k / 6, r[i - 1][1] + (r[i][1] - r[i - 1][1]) * k / 6]);
    for (const [n, s] of Object.entries(NL)) { const r = parse(s), ds = []; for (const q of r) { let b = 1e9; for (const z of g) b = Math.min(b, km(q[1], q[0], z[1], z[0])); ds.push(b); } nr.push(n + ': ' + st(ds)); } }
  console.log('nederland\n' + nr.join('\n')); console.log('NL ringen', NLT.length, NLT.map(p => p.map(r => r.length + '@' + box(r).map(v => v.toFixed(1)))).join(' | '));
}
