// Maakt de compacte data voor de wand: mijn tekening, de echte kust (vereenvoudigd) en de afwijking per punt.
// node maak-data.mjs <countries-10m.json> <uitvoer.js>
import fs from 'node:fs';
import { TRUE, NLT, MINE, LK, parse, area, onLand } from './nakijken-kust.mjs';
import { NL, } from './uit-het-hoofd-2.mjs';
import { NLCITIES } from './uit-het-hoofd-1.mjs';
import { STARS, PI, BACH } from './uit-het-hoofd-3.mjs';
import { rows, km } from './nakijken-steden.mjs';
const rad = Math.PI / 180;
const dp = (r, tol) => { const keep = new Uint8Array(r.length); keep[0] = keep[r.length - 1] = 1; const st = [[0, r.length - 1]]; const cs = Math.cos(r[0][1] * rad); while (st.length) { const [a, b] = st.pop(); let m = 0, k = -1; const [ax, ay] = r[a], dx = (r[b][0] - ax) * cs, dy = r[b][1] - ay, L = Math.hypot(dx, dy); for (let i = a + 1; i < b; i++) { const px = (r[i][0] - ax) * cs, py = r[i][1] - ay, d = L < 1e-9 ? Math.hypot(px, py) : Math.abs(px * dy - py * dx) / L; if (d > m) { m = d; k = i; } } if (m > tol) { keep[k] = 1; st.push([a, k], [k, b]); } } return r.filter((_, i) => keep[i]); };
const enc = (r, q) => { let x = 0, y = 0; return r.map(p => { const a = Math.round(p[0] * q), b = Math.round(p[1] * q), s = (a - x) + ',' + (b - y); x = a; y = b; return s; }).join(' '); };
const flat = []; for (const p of TRUE) for (const r of p) { const a = area(r); if (a > 3500) flat.push({ a, r: dp(r, .2) }); }
flat.sort((a, b) => b.a - a.a); console.log('ringen', flat.length, 'punten', flat.reduce((s, f) => s + f.r.length, 0));
const T = flat.filter(f => f.r.length > 3).map(f => enc(f.r, 10));
// alle echte kustpunten, dunner, in vakken van 1 graad; zoekt van dichtbij naar verder
const G = new Map(), key = (x, y) => (Math.floor(y + 90) * 360 + ((Math.floor(x + 180) % 360) + 360) % 360);
for (const p of TRUE) for (const r of p) { let lx = 1e9, ly = 1e9; for (let i = 1; i < r.length; i++) { const a = r[i - 1], b = r[i]; if (Math.abs(a[0]) > 179.9 && Math.abs(b[0]) > 179.9) continue; const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .08)); for (let k = 0; k < n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n; if (Math.hypot((x - lx) * Math.cos(y * rad), y - ly) < .03) continue; lx = x; ly = y; const c = key(x, y); G.has(c) ? G.get(c).push([x, y]) : G.set(c, [[x, y]]); } } }
const near = (x, y) => { let bd = 1e9, bp = null; for (let R = 1; R <= 6; R++) { const w = Math.ceil(R / Math.max(.12, Math.cos(y * rad))); for (let j = -R; j <= R; j++) for (let i = -w; i <= w; i++) { const c = G.get(key(x + i, Math.max(-90, Math.min(89.9, y + j)))); if (c) for (const p of c) { const d = km(y, x, p[1], p[0]); if (d < bd) { bd = d; bp = p; } } } if (bd < R * 100) break; } return [bp, bd]; };
const F = []; for (const [ri, m] of MINE.entries()) for (let i = 1; i < m.r.length; i++) { const a = m.r[i - 1], b = m.r[i]; if (Math.abs(a[0]) === 180 && Math.abs(b[0]) === 180) continue; const L = km(a[1], a[0], b[1], b[0]), n = Math.max(1, Math.round(L / 130)); for (let k = 0; k < n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n, xx = x > 180 ? x - 360 : x, [, d] = near(xx, y); F.push([Math.round(xx * 10), Math.round(y * 10), Math.round(d) * (onLand(xx, y) ? -1 : 1), k ? 0 : 1, ri]); } }
const abs = F.map(f => Math.abs(f[2])).sort((a, b) => a - b); console.log('vezels', F.length, 'mediaan', abs[abs.length >> 1], 'max', abs.at(-1), 'zee tot land gemaakt', F.filter(f => f[2] > 0).length);
const NLm = Object.entries(NL).map(([n, s]) => n + ':' + enc(parse(s), 100)), NLr = NLT.flatMap(p => p.filter(r => r.some(q => q[0] > 0))).map(r => enc(dp(r, .004), 1000));
const out = { L: MINE.map(m => m.n + ':' + enc(m.r, 10)), K: LK.map(m => enc(m.r, 10)), T, C: rows.map(r => [r.n.split('/').pop().replace(/_/g, ' '), r.cc, r.lat, r.lon, +r.rlat.toFixed(2), +r.rlon.toFixed(2)].join('|')).join('\n'), F: F.map(f => f.slice(0, 4).join(',')).join(' '), FR: MINE.map((_, i) => F.filter(f => f[4] === i).length), N: NLm, NT: NLr, NC: NLCITIES.trim(), S: STARS.trim(), P: PI.replace(/\s/g, ''), B: BACH.trim() };
fs.writeFileSync(process.argv[3], 'var DATA=' + JSON.stringify(out) + ';\n'); console.log('bytes', fs.statSync(process.argv[3]).size, Object.entries(out).map(([k, v]) => k + ' ' + JSON.stringify(v).length).join(', '));
