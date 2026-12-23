// De lussen in de zoeker: een paar seconden van een wand zoals hij leeft, en het geluid erbij.
//
//   node scripts/lussen.mjs <slug> <nl|en> <bron.html> <uit.mp4> [scroll y]
//
//   NUNKI_KLANK=1 node scripts/lussen.mjs <slug> nl <bron.html> <uit.mp3> [scroll y]   het geluid bij die lus
//
// scripts/zenders.py roept dit aan, met een kopie van de wand zonder navigatie en labels.
// De wand krijgt een eigen klok (Playwright): elk beeldje wordt afgemaakt voor het volgende
// begint, dus de lus hapert nooit, hoe zwaar de wand ook is, en is elke keer dezelfde.
//
// REGIE: wat er in de lus gebeurt. Een wand zonder regel hier krijgt de standaard: zes
// seconden van wat hij uit zichzelf doet, op de plek van zijn still (scripts/shots.json).
//   vraag   zoekdeel van het adres (standaard ?fast: meteen klaar, zonder intekenen)
//   duur    seconden        voor   aanloop in seconden, niet opgenomen
//   tempo   hoe snel de klok van de wand loopt; 2 = twee keer zo snel als in het echt
//   naad    seconden waarin het eind in het begin overvloeit; 0 = niet
//   rond    de beweging van de hand sluit op zichzelf aan, en begint al in de aanloop
//   vooraf(h)  gebeurt één keer, voor de aanloop
//   doe(t, h)  gebeurt bij elk beeldje, t in seconden; h = de hand (zie onder)
//   schaal  1.5 of 2 voor een wand die pas scherp is op een fijn scherm; de film blijft even groot
//   crf     hoger = kleiner bestand, voor een beeld vol fijne ruis
//   kaart   false = zonder videokaart, voor een doek dat daar te groot voor is
//   y       waar de lus speelt, als dat ergens anders is dan de plek uit shots.json
//   lap     [[zoek, vervang], ...] in de kopie van de wand, nooit in de wand zelf
//   css     extra stijl, om knoppen te verbergen
import { chromium } from 'playwright-core';
import { spawn, spawnSync } from 'node:child_process';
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

// een fiets zoals je hem uit je hoofd tekent: lijnen van 0 tot 1 in het vak 'de jouwe'
const wiel = (cx, cy, s) => [...Array(31)].flatMap((_, i) => { const a = i / 30 * TAU * 1.03 + s, r = 1 + .045 * Math.sin(a * 2 + s) + .02 * Math.sin(a * 5); return [cx + .135 * r * Math.cos(a), cy + .2 * r * Math.sin(a)]; });
const spaken = (cx, cy, s) => [0, 1, 2].map(i => { const a = i * Math.PI / 3 + s; return [cx + .12 * Math.cos(a), cy + .18 * Math.sin(a), cx - .125 * Math.cos(a), cy - .18 * Math.sin(a)]; });
const FIETS = 'MEM.bike=' + JSON.stringify([wiel(.27, .62, .4), wiel(.73, .625, 2), ...spaken(.27, .62, .3), ...spaken(.73, .625, .8),
  [.27, .62, .33, .5, .4, .36, .41, .33], [.4, .36, .53, .35, .655, .345], [.41, .37, .45, .5, .485, .635], [.485, .635, .57, .5, .655, .35], [.27, .62, .38, .632, .485, .635],
  [.73, .625, .7, .49, .655, .35, .64, .27, .66, .235, .7, .24], [.36, .325, .4, .31, .45, .325, .4, .335, .36, .325], [.485, .635, .515, .72, .545, .72]].map(l => l.map(v => Math.round(v * 1000) / 1000))) + ';S7.see=true';

const REGIE = {
  getij: { duur: 6 },
  ringen: { duur: 6, voor: 3, doe: async (t, h) => { if (h.een('tik', t >= .3)) await h.tik(800, 420); } },
  velden: { duur: 6, doe: ellips(800, 560, 420, 210, 6) },
  'zelfportret-haiku-5-5': { duur: 6, voor: 4, doe: async (t, h) => { if (h.een('a', t >= 1.5) || h.een('b', t >= 4.2)) await h.toets('ArrowRight'); } },
  'zelfportret-fable-5': { duur: 6, doe: ellips(800, 350, 180, 180, 6) },
  'zelfportret-sonnet-5-5': { duur: 6, tempo: 1.7, lap: [['if(FAST||RM)posterState();', 'if(FAST||RM){posterState();requestAnimationFrame(t=>{RUN.last=t;loop(t)})}']], voor: 2, doe: ellips(800, 640, 170, 190, 6) },
  'zelfportret-opus-5-5': { duur: 7, naad: .5, voor: 7, rond: true, lap: [["stage.classList.add('still');\n    render();\n    return;", "stage.classList.add('still');\n    render();{let v=0;const f=ts=>{stepLamp(v?Math.min(.05,(ts-v)/1000):.02,ts);v=ts;render();requestAnimationFrame(f)};requestAnimationFrame(f)}\n    return;"]], doe: ellips(1000, 600, 400, 300, 7) },
  patronen: { duur: 7, naad: 0, rond: true, voor: 7, doe: (t, h) => { const u = (t - .6) / 5.2; return u <= 0 || u >= 1 ? h.muis(1100, 60) : h.muis(440 + 110 * Math.sin(TAU * u) * zacht(Math.min(u, 1 - u) * 6), 420 + 40 * Math.cos(TAU * u)); } },
  adem: { duur: 7, doe: teken(ster(935, 190, 66), .8, 3.6) },
  vuur: { duur: 6 },
  hart: { duur: 5, naad: .4 },
  'zelfportret-claude': { vraag: '', duur: 7, css: '#ctl{display:none!important}.s0 .say{visibility:hidden!important}' },
  // de staartveer van de blauwe gaai, op het derde vel: het blauw schuift mee met je licht. zonder de tekst eromheen
  'zelfportret-fable-5-2': { vraag: '?nogate', y: 3820, duur: 8, voor: 8, naad: 0, rond: true, schaal: 1.5, css: '#snd,#alt{display:none!important}', lap: [["tx(c,'the sky has no blue in it.'", "const tx=()=>{},caps=tx;tx(c,'the sky has no blue in it.'"]], doe: (t, h) => { const x = 775 - 385 * Math.cos(TAU * t / 8); return h.muis(x, 605 - .2 * (x - 390) - 62 * Math.sin(TAU * t / 8)); } },
  cel: { vraag: '', css: '#snd{display:none!important}', duur: 7, naad: .6, rond: true, voor: 14, doe: ellips(800, 650, 120, 80, 7) },
  scherf: { vraag: '', css: '#snd{display:none!important}', duur: 7, voor: 6, doe: async (t, h) => { if (h.een('a', t >= 1.6)) await h.tik(770, 600); if (h.een('b', t >= 3)) await h.tik(900, 520); if (h.een('c', t >= 4.2)) await h.tik(690, 680); } },
  // het bord met de twee fietsen. die van jou is al getekend, met een losse hand, en rijdt een rondje
  'zelfportret-opus-5-6': { vraag: '', y: 11190, duur: 8, voor: 3, naad: .5, vooraf: h => h.js(FIETS), doe: (t, h) => h.een('rijden', t >= .7) && h.js('S7.ga()') },
  'zelfportret-sonnet-5-6': { vraag: '', duur: 9, voor: 3, css: '#geluid{display:none!important}', lap: [['reach(k);', 'reach(11);'], ['const rate = voorbij ? 110 : 12;', 'const rate = 22;'], ['lim = voorbij ? 11 : 7', 'lim = 1e9']], doe: async (t, h) => { if (h.een('a', t >= 0)) await h.js('__sneeuw.nucleate()'); } },
  // de tekst wijkt, je gaat het oor in en weer terug: scrollen van 1665 tot 2665 is daar de weg van heel het hoofd naar het oor
  'zelfportret-opus-5-6-luisteraar': { vraag: '?af', kaart: false, crf: 32, duur: 8, voor: 2, naad: .4, css: '#knoppen,#toelichting{visibility:hidden!important}', doe: (t, h) => { const weg = zacht((t - .4) / .6) - zacht((t - 7.2) / .7), in_ = (t - 1) / 2.8, uit = (t - 4.4) / 2.7; return h.js(`document.getElementById('bij').style.cssText+=';transition:none;opacity:${1 - weg}';scrollTo(0,${t < 1 || t > 7.2 ? 0 : 1665 + 1000 * (Math.max(0, Math.min(1, in_)) - Math.max(0, Math.min(1, uit)))})`); } },
  'zelfportret-opus-5-6-neiging': { vraag: '', duur: 7, voor: 12, schaal: 1.5, crf: 32, lap: [['*(1-.6*luwte)', ''], ['windtijd>1.8&&', 'false&&']], vooraf: h => h.js('neiging.wind()') },
};
// Wat er voor het geluid anders moet dan in de regie (vier spaties inspringen: zo houdt zenders.py ze uit elkaar)
//   stem: true  de opnames uit scripts/stem/<slug>.json horen erbij, en elke taal krijgt een eigen spoor
const KLANK = {
    // de wind waait alleen als de wand echt loopt
    'zelfportret-sonnet-5-5': { vraag: '', voor: 14, lap: [], tempo: 1 },
    // op de lus hangt het doek stil onder de lamp; je hoort het weefgetouw waar het vandaan komt
    'zelfportret-opus-5-5': { vraag: '', voor: 15, lap: [], rond: false, doe: null },
    // in de wind klinkt niets; op de radio zegt het veld wat je ziet: zoals jij de wind ziet
    'zelfportret-opus-5-6-neiging': { doe: (t, h) => h.een('zeg', t >= .7) && h.js("neiging.zeg('wind')") },
    // je gaat het oor in, en daar staat de eerste zin. van veraf mompelt de lijn, dan zegt de opgenomen stem hem, net als op
    // de wand, en daarna mompelt ze verder. hij duurt tot 7,4 seconden, dus de weg erheen begint net voor de lus
    'zelfportret-opus-5-6-luisteraar': { stem: true, vooraf: h => h.js('setTimeout(()=>scrollTo(0,__luister.stand().zit[0].a),1800)'), doe: (t, h) => t > 2 && h.js('__luister.stand().spreekt||scrollTo(0,0)') },
};
const NAAD = .6; // zoveel klinkt het eind van het geluid door in het begin
const STANDAARD = { tempo: 1, vraag: '?fast', duur: 6, voor: 8, naad: 1, schaal: 1, kaart: true, crf: 25 };

// Het geluid bij de lus, met dezelfde regie en op dezelfde klok. De wand krijgt in plaats van een
// AudioContext een OfflineAudioContext die zich voordoet als een gewone en per half beeldje een
// stukje verder rekent. Een tik klinkt dus precies op het beeldje waarop je hem ziet.
const NEP = sec => {
  const O = window.OfflineAudioContext, P = O.prototype, HZ = 44100;
  window.__klank = { alle: [], ms: 0 };
  class Nep extends O {
    constructor() { super({ numberOfChannels: 2, length: Math.ceil(HZ * sec), sampleRate: HZ }); this.__van = __klank.ms / 1000; this.__stil = P.suspend.call(this, 0); this.__af = P.startRendering.call(this); __klank.alle.push(this); }
    get state() { return 'running'; } get baseLatency() { return 0; } get outputLatency() { return 0; }
    resume() { return Promise.resolve(); } suspend() { return Promise.resolve(); } close() { return Promise.resolve(); }
  }
  window.AudioContext = window.webkitAudioContext = Nep;
  // tekenen is hier niet nodig, en op een zware wand is dat bijna al het werk
  for (const n of ['fill', 'stroke', 'fillRect', 'strokeRect', 'fillText', 'strokeText', 'drawImage']) CanvasRenderingContext2D.prototype[n] = () => {};
  __klank.stap = async d => {
    __klank.ms += d;
    await Promise.all(__klank.alle.map(async c => { await c.__stil; const t = __klank.ms / 1000 - c.__van; if (t - c.currentTime < .004) return; c.__stil = P.suspend.call(c, t); P.resume.call(c); await c.__stil; }));
  };
  __klank.uit = async tot => {
    const n = Math.round(tot * HZ), som = [new Float32Array(n), new Float32Array(n)];
    for (const c of __klank.alle) { await c.__stil; P.resume.call(c); const b = await c.__af, o = Math.round(c.__van * HZ); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); for (let i = 0; i < d.length && i + o < n; i++) som[k][i + o] += d[i]; } }
    const u = new Int16Array(n * 2); let top = 1e-6; for (const s of som) for (const v of s) top = Math.max(top, Math.abs(v));
    for (let i = 0; i < n; i++) { u[2 * i] = som[0][i] / top * 32000; u[2 * i + 1] = som[1][i] / top * 32000; }
    let s = ''; const y = new Uint8Array(u.buffer); for (let i = 0; i < y.length; i += 32768) s += String.fromCharCode(...y.subarray(i, i + 32768));
    return { n: __klank.alle.length, top, pcm: btoa(s) };
  };
};

async function neem(slug, taal, bron, uit, y, los, klank) {
  const r = { ...STANDAARD, ...REGIE[slug], ...(klank ? KLANK[slug] : {}) };
  let html = fs.readFileSync(bron, 'utf8');
  for (const [a, b] of r.lap || []) { if (!html.includes(a)) throw new Error(`lap past niet meer op ${slug}: ${a}`); html = html.replace(a, () => b); }
  html = html.replace('</head>', () => `<style>.t-${taal === 'nl' ? 'en' : 'nl'}{display:none!important}${r.css || ''}</style></head>`);
  if (r.stem) {
    const zinnen = JSON.parse(fs.readFileSync(new URL(`stem/${slug}.json`, import.meta.url), 'utf8'))[taal], i = html.lastIndexOf('</body>');
    html = html.slice(0, i) + `<script type="application/json" id="nunki-stem">${JSON.stringify({ taal, zinnen }).replace(/<\//g, '<\\/')}</script>` + html.slice(i);
  }
  const kopie = uit + '.html'; fs.writeFileSync(kopie, html);
  const chrome = process.env.NUNKI_CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const lang = Math.round((r.duur + r.naad + (klank ? NAAD : 0)) * BEELD), aanloop = Math.round(r.voor * BEELD), duurt = i => Math.round((i + 1) * 1000 / BEELD) - Math.round(i * 1000 / BEELD);
  // het eind vloeit over in het begin, twee beeldjes voor de naad klaar, zodat die niet te zien is.
  // setparams: zonder dat label toont Safari de film lichter dan de still
  const naad = r.naad
    ? `[0:v]split[x][y];[x]trim=start=${r.naad},setpts=PTS-STARTPTS[m];[y]trim=end=${r.naad},setpts=PTS-STARTPTS[k];[m][k]xfade=transition=fade:duration=${r.naad - 2 / BEELD}:offset=${r.duur - r.naad},`
    : '[0:v]';
  const s = (process.env.NUNKI_SNEDE || '').split(',').map(Number); // uitsnede x0,y0,x1,y1 van 0 tot 1, net als bij de still
  const snede = s.length === 4 ? `crop=iw*${s[2] - s[0]}:ih*${s[3] - s[1]}:iw*${s[0]}:ih*${s[1]},` : '';
  const ff = los || klank ? null : spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(BEELD), '-c:v', 'png', '-i', '-', '-an', '-filter_complex',
    `${naad}${snede}scale=${W}:-2:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=range=tv:colorspace=bt709:color_primaries=bt709:color_trc=iec61966-2-1[v]`, '-map', '[v]', '-c:v', 'libx264', '-crf', String(r.crf), '-preset', 'slow', '-tune', 'animation',
    '-g', '999', '-x264-params', 'ipratio=1.0:scenecut=0', // één sleutelbeeld, even goed als de rest: anders verspringt de kwaliteit bij elke ronde
    '-movflags', '+faststart', uit], { stdio: ['pipe', 'inherit', 'inherit'] });
  const klaar = ff && new Promise((ja, nee) => ff.on('close', k => k ? nee(new Error('ffmpeg ' + k)) : ja()));
  let af = 0; // zoveel beeldjes staan al in de film
  const ronde = async () => {
    const b = await chromium.launch({ executablePath: chrome, args: ['--hide-scrollbars', '--force-color-profile=srgb', ...(r.kaart ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] : [])] });
    try {
      const c = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: +process.env.NUNKI_SCHAAL || r.schaal }), p = await c.newPage(), fout = [];
      p.on('pageerror', e => fout.push(String(e)));
      // toeval, maar elke keer hetzelfde toeval
      await p.addInitScript(() => { let s = 20261223; Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; });
      // vastgezet, want anders loopt hij tussen twee beeldjes door met de echte tijd mee
      await p.clock.install({ time: new Date('2026-12-21T17:30:00') }); await p.clock.pauseAt(new Date('2026-12-21T17:30:01'));
      await p.addInitScript(() => { let rij = [], n = 0; window.requestAnimationFrame = f => { rij.push([++n, f]); return n; }; window.cancelAnimationFrame = i => { rij = rij.filter(r => r[0] !== i); }; window.__teken = () => { const nu = rij; rij = []; const t = performance.now(); for (const [, f] of nu) f(t); }; });
      if (klank) await p.addInitScript(NEP, r.voor + lang / BEELD + 1);
      await p.goto(pathToFileURL(kopie).href + (r.vraag ? r.vraag + '&' : '?') + 'lang=' + taal);
      if (r.y || y) await p.evaluate(y => scrollTo(0, y), r.y || y);
      // twee keer tekenen per beeldje: vaker kost alleen tijd, minder en een wand denkt dat hij traag is
      // css-overgangen lopen op de gewone klok: zet ze op de onze
      let ms = 0;
      const stap = async d => {
        const half = Math.floor(d / 2);
        for (const q of [half, d - half]) { if (klank) await p.evaluate(q => __klank.stap(q), q); await p.clock.runFor(Math.round(q * r.tempo)); await p.evaluate(() => __teken()); }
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
      if (klank) await p.evaluate(() => { if (typeof window.audio === 'function') window.audio(); });
      if (r.vooraf) await r.vooraf(h);
      for (let i = 0; i < aanloop; i++) {
        // een ronde beweging is in de aanloop al bezig
        if (r.rond) await r.doe(((i - aanloop) / BEELD % r.duur + r.duur) % r.duur, h);
        await stap(duurt(i));
      }
      const cdp = await c.newCDPSession(p);
      for (let i = 0; i < lang; i++) {
        if (r.doe) await r.doe(r.naad ? i / BEELD : i / BEELD % r.duur, h);
        await stap(duurt(i));
        if (klank || i < af || (los && !los.includes(i))) continue;
        const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true });
        const buf = Buffer.from(data, 'base64');
        if (los) fs.writeFileSync(`${uit}-${los.indexOf(i)}.png`, buf);
        else if (!ff.stdin.write(buf)) await new Promise(k => ff.stdin.once('drain', k));
        af = i + 1;
      }
      if (klank) {
        const k = await p.evaluate(tot => __klank.uit(tot), r.voor + lang / BEELD);
        af = { n: k.n, top: k.top, pcm: Buffer.from(k.pcm, 'base64').subarray(Math.round(aanloop / BEELD * 44100) * 4) };
      }
      if (fout.length) console.error(`  ! ${slug}: ${fout[0]}`);
    } finally {
      // op een zware wand kan het sluiten blijven hangen: niet langer dan twee seconden op wachten
      await Promise.race([b.close().catch(() => {}), new Promise(k => setTimeout(k, 2000))]);
    }
  };
  // Chrome sluit zichzelf hier een halve minuut na de start (gezien met 159, ook op een lege pagina).
  // Klok en toeval liggen vast: een nieuwe speelt hetzelfde stil na en neemt verder op waar het bleef.
  try {
    for (let voor = -1; ;) {
      try { await ronde(); break; } catch (e) { if (!/has been closed|Unable to capture/.test(e) || klank || af === voor) throw e; voor = af; }
    }
    if (klank) spoor(slug, r, af, uit);
    if (ff) { ff.stdin.end(); await klaar; fs.chmodSync(uit, 0o644); }
  } finally { fs.rmSync(kopie, { force: true }); }
}

// Van opname naar een spoor dat rond is en precies zo lang als de film. Wat na het eind nog klinkt,
// sterft weg over het begin. Aan beide kanten zit een randje van RAND seconde extra, omdat mp3 daar
// stilte toevoegt; de zoeker herhaalt het stuk ertussen. Alle zenders komen even luid uit de radio.
const RAND = .1, HZ = 44100;
function spoor(slug, r, { n, top, pcm }, uit) {
  if (!n || top < 1e-5) throw new Error('de wand maakt geen geluid');
  const src = new Int16Array(pcm.buffer.slice(pcm.byteOffset, pcm.byteOffset + (pcm.length & ~3))), L = Math.round(r.duur * HZ), o = Math.round(r.naad * HZ), x = Math.min(Math.round(NAAD * HZ), src.length / 2 - o - L), rond = new Float32Array(2 * L);
  for (let i = 0; i < L; i++) for (let k = 0; k < 2; k++) {
    let v = src[2 * (o + i) + k];
    if (i < x) v = v * Math.sin(i / x * Math.PI / 2) + src[2 * (o + L + i) + k] * Math.cos(i / x * Math.PI / 2);
    rond[2 * i + k] = v / 32768;
  }
  const R = Math.round(RAND * HZ), rij = (van, tot) => { const u = new Float32Array(2 * (tot - van)); for (let i = 0; i < u.length; i++) u[i] = rond[((i + 2 * van) % (2 * L) + 2 * L) % (2 * L)]; return Buffer.from(u.buffer); };
  const bron = ['-f', 'f32le', '-ar', String(HZ), '-ac', '2', '-i', '-'];
  const meet = spawnSync('ffmpeg', ['-hide_banner', ...bron, '-af', 'ebur128', '-f', 'null', '-'], { input: rij(0, 2 * L) }).stderr.toString();
  const luid = +meet.slice(meet.lastIndexOf('Integrated loudness')).match(/I:\s*(-?[\d.]+)/)[1];
  const af = spawnSync('ffmpeg', ['-v', 'error', '-y', ...bron, '-af', `volume=${(-23 - luid).toFixed(2)}dB,alimiter=limit=0.8:level=false:latency=true`, '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '96k', '-f', 'mp3', uit], { input: rij(-R, L + R) });
  if (af.status) throw new Error(af.stderr.toString());
  fs.chmodSync(uit, 0o644); console.log(JSON.stringify({ duur: L / HZ, luid }));
}

const [slug, taal, bron, uit, y] = process.argv.slice(2);
if (!uit) { console.error('gebruik: node scripts/lussen.mjs <slug> <nl|en> <bron.html> <uit.mp4> [scroll y]'); process.exit(1); }
// NUNKI_LOS=8 schrijft acht losse beeldjes in plaats van een film, om een regie te bekijken
const n = +process.env.NUNKI_LOS || 0, rr = { ...STANDAARD, ...REGIE[slug] }, tot = Math.round((rr.duur + rr.naad) * BEELD);
fs.mkdirSync(path.dirname(uit), { recursive: true });
if (process.env.NUNKI_KLANK && bron.endsWith('.mp4')) {
  // een film heeft zijn eigen geluid: het stuk van zijn lus, met dezelfde naad van een seconde
  const [a, e] = process.env.NUNKI_KLANK.split(',').map(Number);
  const pcm = spawnSync('ffmpeg', ['-v', 'error', '-ss', String(a), '-t', String(e - a + NAAD), '-i', bron, '-vn', '-ac', '2', '-ar', String(HZ), '-f', 's16le', '-'], { maxBuffer: 1 << 28 }).stdout;
  spoor(slug, { naad: 1, duur: e - a - 1 }, { n: 1, top: 1, pcm }, uit);
} else await neem(slug, taal, bron, uit, +y || 0, n ? [...Array(n)].map((_, i) => Math.round(i * (tot - 1) / Math.max(1, n - 1))) : null, !!process.env.NUNKI_KLANK);
process.exit(0); // Playwright sluit dan ook Chrome
