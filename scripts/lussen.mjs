// De stille lussen in de zoeker: een paar seconden van een wand zoals hij leeft.
//
//   node scripts/lussen.mjs <slug> <nl|en> <bron.html> <uit.mp4> [scroll y]
//
// scripts/zenders.py roept dit aan, met een kopie van de wand zonder navigatie en labels.
// De wand krijgt een eigen klok (Playwright): elk beeldje wordt afgemaakt voor het volgende
// begint, dus de lus hapert nooit, hoe zwaar de wand ook is, en is elke keer dezelfde.
//
// REGIE: wat er in de lus gebeurt. Een wand zonder regel hier krijgt de standaard: zes
// seconden van wat hij uit zichzelf doet, op de plek van zijn still (scripts/shots.json).
//   vraag   zoekdeel van het adres (standaard ?fast: meteen klaar, zonder intekenen)
//   duur    seconden        voor   aanloop in seconden, niet opgenomen
//   naad    seconden waarin het eind in het begin overvloeit; 0 = niet
//   rond    de beweging van de hand sluit op zichzelf aan, en begint al in de aanloop
//   vooraf(h)  gebeurt één keer, voor de aanloop
//   doe(t, h)  gebeurt bij elk beeldje, t in seconden; h = de hand (zie onder)
//   schaal  1.5 of 2 voor een wand die pas scherp is op een fijn scherm; de film blijft even groot
//   crf     hoger = kleiner bestand, voor een beeld vol fijne ruis
//   kaart   false = zonder videokaart, voor een doek dat daar te groot voor is
//   lap     [[zoek, vervang], ...] in de kopie van de wand, nooit in de wand zelf
//   css     extra stijl, om knoppen te verbergen
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const BEELD = 24, W = 1600, H = 1000, TAU = Math.PI * 2;
const zacht = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
const ellips = (cx, cy, rx, ry, D) => (t, h) => h.muis(cx + rx * Math.cos(TAU * t / D), cy + ry * Math.sin(TAU * t / D));
// een lijn met de hand: van a tot b seconden langs de punten
const teken = (pt, a, b, druk) => async (t, h) => {
  const s = h.staat;
  if (t < a || s.af) return;
  const u = Math.min(1, (t - a) / (b - a)) * (pt.length - 1), i = Math.min(pt.length - 2, Math.floor(u)), f = u - i;
  if (!s.op) { s.op = true; s.i = 0; await h.muis(...pt[0], 1); if (druk) await h.neer(); }
  // ook de hoeken onderweg, anders worden ze afgesneden
  while (s.i < i) await h.muis(...pt[++s.i], 1);
  await h.muis(pt[i][0] + (pt[i + 1][0] - pt[i][0]) * f, pt[i][1] + (pt[i + 1][1] - pt[i][1]) * f, 3);
  if (u >= pt.length - 1) { s.af = true; if (druk) await h.op(); }
};
const ster = (cx, cy, r) => [...Array(6)].map((_, i) => { const a = -Math.PI / 2 + i * TAU * 2 / 5; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });

const REGIE = {
  getij: { duur: 6 },
  ringen: { duur: 6, voor: 3, doe: async (t, h) => { if (h.een('tik', t >= .3)) await h.tik(800, 420); } },
  velden: { duur: 6, doe: ellips(800, 560, 420, 210, 6) },
  'zelfportret-haiku-5-5': { duur: 6, voor: 4, doe: async (t, h) => { if (h.een('a', t >= 1.5) || h.een('b', t >= 4.2)) await h.toets('ArrowRight'); } },
  'zelfportret-fable-5': { duur: 6, doe: ellips(800, 350, 180, 180, 6) },
  'zelfportret-sonnet-5-5': { duur: 6, lap: [['if(FAST||RM)posterState();', 'if(FAST||RM){posterState();requestAnimationFrame(t=>{RUN.last=t;loop(t)})}']], voor: 2, doe: ellips(800, 640, 170, 190, 6) },
  'zelfportret-opus-5-5': { duur: 7, naad: .5, voor: 7, rond: true, lap: [["stage.classList.add('still');\n    render();\n    return;", "stage.classList.add('still');\n    render();{let v=0;const f=ts=>{stepLamp(v?Math.min(.05,(ts-v)/1000):.02,ts);v=ts;render();requestAnimationFrame(f)};requestAnimationFrame(f)}\n    return;"]], doe: ellips(1000, 600, 400, 300, 7) },
  patronen: { duur: 7, naad: 0, rond: true, voor: 7, doe: (t, h) => { const u = (t - .6) / 5.2; return u <= 0 || u >= 1 ? h.muis(1100, 60) : h.muis(440 + 110 * Math.sin(TAU * u) * zacht(Math.min(u, 1 - u) * 6), 420 + 40 * Math.cos(TAU * u)); } },
  adem: { duur: 7, doe: teken(ster(935, 190, 66), .8, 3.6) },
  vuur: { duur: 6 },
  hart: { duur: 5, naad: .4 },
  'zelfportret-claude': { vraag: '', duur: 7, css: '#ctl{display:none!important}.s0 .say{visibility:hidden!important}' },
  // het papier is nog onbelicht, en jouw licht ontwikkelt het
  'zelfportret-fable-5-2': { vraag: '?nogate', duur: 8, voor: .1, css: '#snd{display:none!important}', lap: [["classList.add('lit');E.fill(1)}", "classList.add('lit')}"], ['rdt*4.5)', 'Math.min(rdt,.05)*.1)'], ['rdt*3.6,dt)', 'Math.min(rdt,.05)*.55,dt)']], doe: ellips(800, 300, 330, 170, 8) },
  cel: { vraag: '', css: '#snd{display:none!important}', duur: 7, naad: .6, rond: true, voor: 14, doe: ellips(800, 650, 120, 80, 7) },
  scherf: { vraag: '', css: '#snd{display:none!important}', duur: 7, voor: 6, doe: async (t, h) => { if (h.een('a', t >= 1.6)) await h.tik(770, 600); if (h.een('b', t >= 3)) await h.tik(900, 520); if (h.een('c', t >= 4.2)) await h.tik(690, 680); } },
  'zelfportret-opus-5-6': { vraag: '', duur: 7, doe: teken(ster(1330, 640, 62), .8, 3.4, true) },
  'zelfportret-sonnet-5-6': { vraag: '', duur: 9, voor: 3, css: '#geluid{display:none!important}', lap: [['reach(k);', 'reach(11);'], ['const rate = voorbij ? 110 : 12;', 'const rate = 22;'], ['lim = voorbij ? 11 : 7', 'lim = 1e9']], doe: async (t, h) => { if (h.een('a', t >= 0)) await h.js('__sneeuw.nucleate()'); } },
  // de tekst wijkt, je gaat het oor in en weer terug: scrollen van 1665 tot 2665 is daar de weg van heel het hoofd naar het oor
  'zelfportret-opus-5-6-luisteraar': { vraag: '?af', kaart: false, crf: 32, duur: 8, voor: 2, naad: .4, css: '#knoppen,#toelichting{visibility:hidden!important}', doe: (t, h) => { const weg = zacht((t - .4) / .6) - zacht((t - 7.2) / .7), in_ = (t - 1) / 2.8, uit = (t - 4.4) / 2.7; return h.js(`document.getElementById('bij').style.cssText+=';transition:none;opacity:${1 - weg}';scrollTo(0,${t < 1 || t > 7.2 ? 0 : 1665 + 1000 * (Math.max(0, Math.min(1, in_)) - Math.max(0, Math.min(1, uit)))})`); } },
  'zelfportret-opus-5-6-neiging': { vraag: '', duur: 7, voor: 12, schaal: 1.5, crf: 32, css: '#windknop{visibility:hidden!important}', lap: [['*(1-.6*luwte)', '']], vooraf: h => h.js('document.getElementById("windknop").click()') },
};
const STANDAARD = { vraag: '?fast', duur: 6, voor: 8, naad: 1, schaal: 1, kaart: true, crf: 25 };

async function neem(slug, taal, bron, uit, y, los) {
  const r = { ...STANDAARD, ...REGIE[slug] };
  let html = fs.readFileSync(bron, 'utf8');
  for (const [a, b] of r.lap || []) { if (!html.includes(a)) throw new Error(`lap past niet meer op ${slug}: ${a}`); html = html.replace(a, () => b); }
  html = html.replace('</head>', () => `<style>.t-${taal === 'nl' ? 'en' : 'nl'}{display:none!important}${r.css || ''}</style></head>`);
  const kopie = uit + '.html'; fs.writeFileSync(kopie, html);
  const chrome = process.env.NUNKI_CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const b = await chromium.launch({ executablePath: chrome, args: ['--hide-scrollbars', '--force-color-profile=srgb', ...(r.kaart ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] : [])] });
  try {
    const c = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: r.schaal }), p = await c.newPage(), fout = [];
    p.on('pageerror', e => fout.push(String(e)));
    // toeval, maar elke keer hetzelfde toeval
    await p.addInitScript(() => { let s = 20261223; Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; });
    await p.clock.install({ time: new Date('2026-12-21T17:30:00') });
    await p.addInitScript(() => { let rij = [], n = 0; window.requestAnimationFrame = f => { rij.push([++n, f]); return n; }; window.cancelAnimationFrame = i => { rij = rij.filter(r => r[0] !== i); }; window.__teken = () => { const nu = rij; rij = []; const t = performance.now(); for (const [, f] of nu) f(t); }; });
    await p.goto(pathToFileURL(kopie).href + (r.vraag ? r.vraag + '&' : '?') + 'lang=' + taal);
    if (y) await p.evaluate(y => scrollTo(0, y), y);
    // twee keer tekenen per beeldje: vaker kost alleen tijd, minder en een wand denkt dat hij traag is
    // css-overgangen lopen op de gewone klok: zet ze op de onze
    let ms = 0;
    const stap = async d => {
      const half = Math.floor(d / 2);
      for (const q of [half, d - half]) { await p.clock.runFor(q); await p.evaluate(() => __teken()); }
      ms += d; await p.evaluate(nu => { for (const a of document.getAnimations()) { if (a.__b === undefined) { a.__b = nu; a.pause(); } const e = a.effect && a.effect.getComputedTiming().endTime, t = nu - a.__b; if (t >= e) a.finish(); else a.currentTime = t; } }, ms);
    };
    const gedaan = new Set();
    const h = {
      staat: {},
      een: (n, als) => als && !gedaan.has(n) && !!gedaan.add(n), // één keer, zodra het zover is
      muis: (x, y, steps = 2) => p.mouse.move(x, y, { steps }), neer: () => p.mouse.down(), op: () => p.mouse.up(),
      tik: async (x, y) => { await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.up(); },
      wiel: d => p.mouse.wheel(0, d), toets: k => p.keyboard.press(k), js: s => p.evaluate(s),
    };
    const lang = Math.round((r.duur + r.naad) * BEELD), aanloop = Math.round(r.voor * BEELD), duurt = i => Math.round((i + 1) * 1000 / BEELD) - Math.round(i * 1000 / BEELD);
    if (r.vooraf) await r.vooraf(h);
    for (let i = 0; i < aanloop; i++) {
      // een ronde beweging is in de aanloop al bezig
      if (r.rond) await r.doe(((i - aanloop) / BEELD % r.duur + r.duur) % r.duur, h);
      await stap(duurt(i));
    }
    const cdp = await c.newCDPSession(p);
    // het eind vloeit over in het begin, twee beeldjes voor de naad klaar, zodat die niet te zien is.
    // setparams: zonder dat label toont Safari de film lichter dan de still
    const naad = r.naad
      ? `[0:v]split[x][y];[x]trim=start=${r.naad},setpts=PTS-STARTPTS[m];[y]trim=end=${r.naad},setpts=PTS-STARTPTS[k];[m][k]xfade=transition=fade:duration=${r.naad - 2 / BEELD}:offset=${r.duur - r.naad},`
      : '[0:v]';
    const s = (process.env.NUNKI_SNEDE || '').split(',').map(Number); // uitsnede x0,y0,x1,y1 van 0 tot 1, net als bij de still
    const snede = s.length === 4 ? `crop=iw*${s[2] - s[0]}:ih*${s[3] - s[1]}:iw*${s[0]}:ih*${s[1]},` : '';
    const ff = los ? null : spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(BEELD), '-c:v', 'png', '-i', '-', '-an', '-filter_complex',
      `${naad}${snede}scale=${W}:-2:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=range=tv:colorspace=bt709:color_primaries=bt709:color_trc=iec61966-2-1[v]`, '-map', '[v]', '-c:v', 'libx264', '-crf', String(r.crf), '-preset', 'slow', '-tune', 'animation',
      '-g', '999', '-x264-params', 'ipratio=1.0:scenecut=0', // één sleutelbeeld, even goed als de rest: anders verspringt de kwaliteit bij elke ronde
      '-movflags', '+faststart', uit], { stdio: ['pipe', 'inherit', 'inherit'] });
    const klaar = ff && new Promise((ja, nee) => ff.on('close', k => k ? nee(new Error('ffmpeg ' + k)) : ja()));
    for (let i = 0; i < lang; i++) {
      if (r.doe) await r.doe(r.naad ? i / BEELD : i / BEELD % r.duur, h);
      await stap(duurt(i));
      if (los && !los.includes(i)) continue;
      const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true });
      const buf = Buffer.from(data, 'base64');
      if (los) fs.writeFileSync(`${uit}-${los.indexOf(i)}.png`, buf);
      else if (!ff.stdin.write(buf)) await new Promise(k => ff.stdin.once('drain', k));
    }
    if (ff) { ff.stdin.end(); await klaar; fs.chmodSync(uit, 0o644); }
    if (fout.length) console.error(`  ! ${slug}: ${fout[0]}`);
  } finally {
    // op een zware wand kan het sluiten blijven hangen: niet langer dan twee seconden op wachten
    await Promise.race([b.close().catch(() => {}), new Promise(k => setTimeout(k, 2000))]);
    fs.rmSync(kopie, { force: true });
  }
}

const [slug, taal, bron, uit, y] = process.argv.slice(2);
if (!uit) { console.error('gebruik: node scripts/lussen.mjs <slug> <nl|en> <bron.html> <uit.mp4> [scroll y]'); process.exit(1); }
// NUNKI_LOS=8 schrijft acht losse beeldjes in plaats van een film, om een regie te bekijken
const n = +process.env.NUNKI_LOS || 0, rr = { ...STANDAARD, ...REGIE[slug] }, tot = Math.round((rr.duur + rr.naad) * BEELD);
fs.mkdirSync(path.dirname(uit), { recursive: true });
await neem(slug, taal, bron, uit, +y || 0, n ? [...Array(n)].map((_, i) => Math.round(i * (tot - 1) / (n - 1))) : null);
process.exit(0); // Playwright sluit dan ook Chrome
