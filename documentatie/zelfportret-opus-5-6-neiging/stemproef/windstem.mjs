// De stem van het veld: wind die bijna woorden wordt. Niets opgenomen, alleen ruis door vijf mondholtes (zoals MOND in
// de klas van Opus 5.6, dezelfde klanktabel), maar zonder stembanden. (opus 5.6, 23 december 2026)
//   zeg(klanken, {w}) -> {L, R, sr}      w: 0 = een fluisterende mond, 1 = wind waar je een zin in vermoedt
// Klanken met spaties ertussen. ' voor een klinker = nadruk, _300 = driehonderd ms wachten.
const SR = 32000, PI = Math.PI, klem = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t;
const V = { aa: [200, 795, 1301, 2565], A: [115, 679, 1051, 2619], ee: [190, 420, 1990, 2553, 330, 2160, 2680], E: [115, 583, 1725, 2471], ie: [120, 294, 2208, 2766], I: [100, 388, 2003, 2571], oo: [190, 490, 930, 2481, 380, 800, 2400], O: [110, 523, 866, 2692], oe: [130, 339, 810, 2323], ei: [200, 610, 1680, 2480, 370, 2120, 2640], '@': [70, 470, 1480, 2400],
  V: [110, 640, 1190, 2390], ae: [150, 660, 1720, 2410], ah: [190, 730, 1090, 2440], ey: [190, 490, 1940, 2520, 330, 2210, 2850], ow: [190, 510, 1010, 2350, 370, 860, 2260], uw: [170, 310, 1050, 2240], aw: [190, 570, 840, 2410] };
// soort, duur, waar de klinker heen buigt, ruis [sterkte, midden, breedte, midden, breedte, deel], plof
const C = { p: ['stop', 80, 220, 850, 2200, [.10, 900, 1400, 2600, 2500, .5], 9], b: ['stopv', 62, 220, 850, 2200, [.07, 700, 1200, 2200, 2500, .5], 7], t: ['stop', 88, 220, 1780, 2750, [.30, 5600, 2800, 3500, 1600, .7], 30], d: ['stopv', 52, 220, 1780, 2750, [.18, 4600, 2600, 3200, 2000, .6], 10], k: ['stop', 85, 220, 1900, 2350, [.26, 1900, 800, 4200, 2200, .35], 26],
  f: ['fric', 100, 260, 1000, 2250, [.10, 5200, 7000, 1500, 2500, .6]], v: ['fricv', 80, 260, 1000, 2250, [.085, 5200, 7000, 1500, 2500, .5]], s: ['fric', 115, 260, 1720, 2650, [.25, 6600, 2500, 4700, 1800, .45]], z: ['fricv', 90, 260, 1720, 2650, [.19, 6400, 2500, 4500, 1800, .45]], x: ['fric', 110, 420, 1450, 2350, [.24, 1500, 650, 3300, 1500, .42]], G: ['fricv', 85, 380, 1500, 2350, [.2, 1500, 650, 3300, 1500, .45]], h: ['asp', 65, 500, 1500, 2500], S: ['fric', 90, 280, 1850, 2500, [.2, 3100, 1100, 5300, 2200, .7]], D: ['fricv', 55, 300, 1500, 2600, [.04, 6000, 6000, 2500, 3000, .4]],
  m: ['nas', 95, 260, 980, 2200], n: ['nas', 92, 260, 1680, 2550], N: ['nas', 125, 270, 2100, 2500], l: ['liq', 72, 340, 1150, 2650], r: ['tik', 60, 450, 1380, 2300], R: ['liq', 75, 390, 1200, 1650], w: ['liq', 68, 320, 900, 2250], j: ['liq', 62, 285, 2250, 2950] };
const HARD = { vow: 1, nas: .62, liq: .62, tik: .6, fricv: .2, stopv: .06, asp: .75, stop: 0, fric: .04 };

function glad(a, ms) {                            // een venster in de vorm van een klok: hoe breder, hoe meer de woorden vervagen
  const n = Math.round(ms * 3 / DT); if (n < 1) return a; const k = []; let s = 0;
  for (let i = -n; i <= n; i++) { const g = Math.exp(-.5 * (i * DT / ms) ** 2); k.push(g); s += g; }
  const u = new Float64Array(a.length); for (let i = 0; i < a.length; i++) { let q = 0; for (let j = -n; j <= n; j++) q += a[klem(i + j, 0, a.length - 1)] * k[j + n]; u[i] = q / s; } return u;
}
const DT = 2.5, STAP = Math.round(SR * DT / 1000);

export function zeg(klanken, { w = 0, tempo = 1.16, seed = 5, hoger = 1, voor = 900, na = 1500, neus = [.28, 3.2] } = {}) {
  const rek = tempo * (1 + .32 * w), sg = [];
  const T = klanken.trim().split(/\s+/);
  T.forEach((q, i) => {
    if (q[0] === '_') { sg.push({ k: 'wacht', d: +q.slice(1), f: null, h: 0 }); return; }
    const druk = q[0] === "'", s = druk ? q.slice(1) : q, v = V[s], c = C[s]; if (!v && !c) throw new Error('onbekende klank ' + s);
    if (v) sg.push({ k: 'vow', d: v[0] * rek * (druk ? 1.28 : 1), f: v.slice(1, 4), g: v.length > 4 ? v.slice(4) : null, h: druk ? 1.3 : s === '@' ? .6 : .85 });
    else sg.push({ k: c[0], d: c[1] * mix(1, rek, .5), f: c.slice(2, 5), r: c[5], bu: c[6], h: c[0] === 'nas' ? neus[0] : HARD[c[0]] });
  });
  const laatst = sg.filter(x => x.k === 'vow').at(-1); laatst.d *= 1.35;                       // het eind van een zin rekt uit
  const duur = sg.reduce((a, x) => a + x.d, 0), tot = voor + duur + na, n = Math.ceil(tot / DT);
  let F = [0, 1, 2].map(() => new Float64Array(n)), A = new Float64Array(n), Z = new Float64Array(n), M = new Float64Array(n), B = [0, 1, 2, 3, 4].map(() => new Float64Array(n)), bw = new Float64Array(n);
  // in de rust staat de mond al klaar voor de volgende klank, anders hoor je een w die er niet is
  const eerst = sg.find(x => x.f).f, RUST = sg.findLast(x => x.f).f; let i0 = 0, t = voor, vorigR = [0, 3000, 3000, 3000, 3000, .4];
  const zet = (i, f, a, z, r, m, b) => { for (let k = 0; k < 3; k++) F[k][i] = f[k]; A[i] = a; Z[i] = z; for (let k = 0; k < 5; k++) B[k][i] = r[k + 1]; M[i] = m; bw[i] = b; };
  for (; i0 * DT < voor; i0++) zet(i0, eerst, 0, 0, vorigR, 0, 1);
  sg.forEach((x, j) => {
    const nv = sg.slice(j + 1).find(y => y.f), e = t + x.d, f0 = (x.k === 'asp' || x.k === 'wacht') && nv ? nv.f.slice() : x.f || RUST; if (x.r) vorigR = x.r;
    if (x.k === 'stop' && sg[j + 1]?.k === 'vow' && x.r[1] < 2000 && x.r[2] < 1000) f0[1] = klem(sg[j + 1].f[1] * 1.08 + 80, 1000, 2300);
    for (; i0 * DT < e && i0 < n; i0++) {
      const u = (i0 * DT - t) / x.d; let f = f0, a = x.h, z = 0;
      if (x.g) { const q = klem((u - .2) / .62, 0, 1); f = f.map((v, k) => mix(v, x.g[k], q)); }
      if (x.k === 'vow') a *= 1 - .22 * u;
      if (x.k === 'fric' || x.k === 'fricv') z = x.r[0] * Math.sin(PI * klem(u * .9 + .05, 0, 1)) ** .5;
      if (x.bu) { const los = 1 - (x.bu + (x.k === 'stop' ? 22 : 0)) / x.d; if (u >= los) { z = x.r[0] * (1 - .6 * (u - los) / (1 - los)); if (x.k === 'stop' && u > los + x.bu / x.d) a = .45; } else a = x.h; }
      if (x.k === 'tik') a *= .62 + .38 * Math.cos(u * 4 * PI);
      zet(i0, f.map((v, k) => v * (k ? hoger : 1)), a, z, vorigR, 1, x.k === 'nas' ? neus[1] : 1);
    }
    t = e;
  });
  for (; i0 < n; i0++) zet(i0, RUST, 0, 0, vorigR, 0, 1);
  F = F.map(a => glad(a, mix(13, 46, w))); A = glad(A, mix(5, 42, w * w)); Z = glad(Z, mix(3, 30, w * w)); M = glad(M, 160); B = B.map(a => glad(a, 6)); bw = glad(bw, 10);

  // de wind zelf: hij komt op, wordt even mond, en waait weg. Zijn gehuil volgt de tweede mondholte, zoals fluittaal.
  const N = n * STAP, uit = [new Float32Array(N), new Float32Array(N)], stemdeel = mix(1, .52, w), winddeel = mix(.10, .62, w), huil = mix(.0, .85, w);
  let sd = seed * 7919 + 13; const ruis = () => { sd = Math.imul(sd, 1664525) + 1013904223 | 0; return sd / 2147483648; };
  const BR = [150, 130, 170, 230, 320, 480, 700], FV = [3500, 4500, 5600, 7000], res = () => [0, 0];
  const mond = [0, 1, 2, 3, 4, 5, 6].map(res), fz = [res(), res()], kant = [0, 1].map(() => ({ laag: [res(), res()], huil: [res(), res()], p: 0, lp: 0 }));
  const co = (f, b) => { const r = Math.exp(-PI * b / SR); return [2 * r * Math.cos(2 * PI * f / SR), -r * r]; };
  let dx = 0, dy = 0;
  for (let i = 0; i < n; i++) {
    const ms = i * DT, deel = ms / tot, vlaag = .72 + .2 * Math.sin(ms * .0021 + seed) + .12 * Math.sin(ms * .0057 + 1.7 * seed), op = Math.sin(PI * klem(deel * 1.06 - .02, 0, 1)) ** .8;
    const f = [F[0][i], F[1][i], F[2][i], ...FV], c = f.map((q, k) => co(q, BR[k] * bw[i])), g = c.map(([b, a]) => 1 - b - a);
    const z1 = co(B[0][i], B[1][i]), z2 = co(B[2][i], B[3][i]), g1 = (1 + z1[1]) * .8, g2 = (1 + z2[1]) * .8 * B[4][i];
    const hf = mix(520 + 170 * Math.sin(ms * .0013 + seed) + 90 * Math.sin(ms * .0041), klem(F[1][i] * .62, 480, 1500), M[i]), hb = hf / 11, ch = co(hf, hb), ch2 = co(hf * 1.52, hb * 1.6), gh = 1 + ch[1], gh2 = (1 + ch2[1]) * .5;
    const cl = co(360 + 150 * vlaag, 620), gl = 1 + cl[1], dicht = 1 - klem(A[i], 0, 1);
    for (let j = 0; j < STAP; j++) {
      const q = i * STAP + j, r0 = ruis(); let e = r0 * A[i] * .8;
      for (let k = 0; k < 7; k++) { const m = mond[k], y = g[k] * e + c[k][0] * m[0] + c[k][1] * m[1]; m[1] = m[0]; m[0] = y; e = y; }
      const y = e - dx + .985 * dy; dx = e; dy = y;                                             // een mond straalt het laag niet uit
      const r1 = ruis(), a1 = g1 * r1 + z1[0] * fz[0][0] + z1[1] * fz[0][1]; fz[0][1] = fz[0][0]; fz[0][0] = a1; const a2 = g2 * r1 + z2[0] * fz[1][0] + z2[1] * fz[1][1]; fz[1][1] = fz[1][0]; fz[1][0] = a2;
      const stem = (y * 5.2 + (a1 + a2) * Z[i] * mix(3.4, 2.2, w)) * stemdeel;
      for (let k = 0; k < 2; k++) {
        const K = kant[k], r = ruis(); K.p += (r - K.p) * .16;
        const l = gl * K.p + cl[0] * K.laag[0][0] + cl[1] * K.laag[0][1]; K.laag[0][1] = K.laag[0][0]; K.laag[0][0] = l;
        const h = gh * r + ch[0] * K.huil[0][0] + ch[1] * K.huil[0][1]; K.huil[0][1] = K.huil[0][0]; K.huil[0][0] = h; const h2 = gh2 * r + ch2[0] * K.huil[1][0] + ch2[1] * K.huil[1][1]; K.huil[1][1] = K.huil[1][0]; K.huil[1][0] = h2;
        uit[k][q] = stem + op * vlaag * (l * winddeel * 2.2 + (h + h2) * huil * mix(.35, .55 + .75 * klem(A[i], 0, 1.3), M[i]) + r * .010 * winddeel * dicht);
      }
    }
  }
  // even hard maken, gemeten waar er gesproken wordt
  let s = 0, k = 0, top = 0; const van = voor / 1000 * SR | 0, tm = (voor + duur) / 1000 * SR | 0; for (let i = van; i < tm; i++) { s += uit[0][i] ** 2; k++; }
  const m = 10 ** (-25 / 20) / Math.sqrt(s / k); for (const u of uit) for (let i = 0; i < N; i++) { u[i] *= m; top = Math.max(top, Math.abs(u[i])); }
  if (top > .8) for (const u of uit) for (let i = 0; i < N; i++) u[i] *= .8 / top;
  const rand = SR * .25 | 0; for (const u of uit) for (let i = 0; i < rand; i++) { u[i] *= i / rand; u[N - 1 - i] *= i / rand; }
  return { L: uit[0], R: uit[1], sr: SR, spraak: [voor / 1000, (voor + duur) / 1000] };
}

// de lastigste zin: trager en met meer neus, anders hoor je geen n (op verstaan gekozen, 23 december 2026)
export const APART = { 'nl-wie': { neus: [.58, 1.9], tempo: 1.3 }, 'nl-vraag': { hoger: 1.09, voor: 500 }, 'en-vraag': { hoger: 1.09, voor: 500 } };
export const ZINNEN = {
  nl: { dichtbij: "v A n d 'I x t b 'ei _420 s p 'oo r @ n v A n m I l j 'oe n @ h 'A n d @ n", ver: "v A n v 'E r _420 'ee n z 'A x t @ h 'E l I N", zien: "z oo A l s j 'ei d @ w 'I n t s 'ie t", wie: "@ n n 'ei G I N n aa R w 'aa R", vraag: "w 'aa r" },
  en: { dichtbij: "'V p k l 'ow s _420 t R 'ey s I z @ v m 'I l j @ n z @ v h 'ae n d z", ver: "f R @ m @ f 'ah R _420 w 'V n d S 'E n t @ l s l 'ow p", zien: "D @ w 'ey j uw s 'ie D @ w 'I n d", wie: "@ l 'ie n I N t @ w 'aw d t R 'uw", vraag: "'aw R t @ w 'aw d w 'E R" },
};
