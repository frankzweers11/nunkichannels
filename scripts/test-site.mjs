#!/usr/bin/env node
// Test alles buiten de wanden (zoeker, gids, filmspeler, voet onder een wand) in WebKit.
//
//   node scripts/test-site.mjs [--url https://nunkichannels.test] [--out .cache/test] [--alleen zoeker,adres,ruis,meeloop,lussen,gids,film,geluid,thuis,wissel,knoppen,balk,voet,telefoon]
//
// Draait op de lokale preview (Herd). Schrijft screenshots en zegt per stap goed of FOUT.
import { webkit } from 'playwright-core';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; };
const U = opt('url', 'https://nunkichannels.test').replace(/\/$/, ''), out = opt('out', path.join(root, '.cache', 'test')), alleen = opt('alleen', '').split(',').filter(Boolean);
fs.mkdirSync(out, { recursive: true });
const Z = JSON.parse(fs.readFileSync(path.join(root, 'scripts/zenders.json'), 'utf8')).zenders, N = Z.length;
const nr = s => Z.findIndex(z => z.slug === s) + 1;
const browser = await webkit.launch();
let mis = 0;
const zeg = (naam, goed, extra = '') => { if (!goed) mis++; console.log((goed ? 'goed  ' : 'FOUT  ') + naam + (extra !== '' ? '  ' + extra : '')); };
async function blad(adres, vp = { width: 1440, height: 900 }, telefoon = false) {
  const c = await browser.newContext({ viewport: vp, ignoreHTTPSErrors: true, hasTouch: telefoon, isMobile: telefoon, deviceScaleFactor: telefoon ? 2 : 1 });
  const p = await c.newPage(); p.fouten = [];
  p.on('pageerror', e => p.fouten.push(String(e))); p.on('console', m => { if (m.type() === 'error') p.fouten.push(m.text()); });
  p.on('response', r => { if (r.status() >= 400) p.fouten.push(r.status() + ' ' + r.url()); });
  await p.goto(U + adres, { waitUntil: 'load' }); await p.waitForTimeout(700);
  await p.waitForFunction(() => !window.NUNKI_ZOEKER || NUNKI_ZOEKER.pos() % 1 === 0); return p; // de zoeker komt uit de ruis binnen
}
const foto = (p, n, o = {}) => p.screenshot({ path: path.join(out, n + '.jpg'), type: 'jpeg', quality: 82, ...o });
// de knoppen bovenin vallen weg als je scrolt of stilzit: net als een bezoeker eerst met de muis naar boven
const druk = async (p, f, q) => { await p.mouse.move(800, 40); await p.mouse.move(806, 36); await f.locator(q).click(); };
const pos = p => p.evaluate(() => NUNKI_ZOEKER.pos());
const rust = async (p, ms = 1700) => { await p.waitForTimeout(ms); return pos(p); };
const naam = p => p.evaluate(() => NUNKI_ZOEKER.el.querySelector('.zk-naam').textContent);

const delen = {
  async zoeker() {
    const p = await blad('/');
    zeg('homepage staat op de nieuwste', await pos(p) === N, await naam(p)); zeg('adres blijft kaal', await p.evaluate(() => location.pathname + location.hash) === '/');
    await foto(p, 'zoeker');
    const s = await p.locator('.zk-schaal').boundingBox();
    await p.mouse.move(700, s.y + 60); await p.mouse.down(); await p.mouse.move(760, s.y + 60, { steps: 6 }); await foto(p, 'zoeker-ruis'); await p.mouse.move(850, s.y + 60, { steps: 6 }); await p.mouse.up();
    let q = await rust(p); zeg('slepen draait terug en klikt vast', q < N && q % 1 === 0, q);
    const k = await p.locator('.zk-draai').boundingBox(), cx = k.x + k.width / 2, cy = k.y + k.height / 2;
    await p.locator('.zk-draai').click(); let q2 = await rust(p); zeg('tik op de knop zoekt verder dezelfde kant op', q2 === q - 1, q2);
    await p.mouse.move(cx + 50, cy); await p.mouse.down(); for (let a = 0; a <= 130; a += 8) await p.mouse.move(cx + 50 * Math.cos(a * Math.PI / 180), cy - 50 * Math.sin(a * Math.PI / 180)); await p.mouse.up();
    q = await rust(p); zeg('knop linksom: een terug', q === q2 - 1, q);
    await p.locator('.zk-balk a').nth(7).click(); q = await rust(p); zeg('kleur aanklikken springt', q === 8 && await naam(p) === 'patronen', await naam(p)); await foto(p, 'zoeker-patronen');
    zeg('adres volgt', await p.evaluate(() => location.pathname + location.hash) === '/zender/patronen/');
    await p.keyboard.press('ArrowRight'); q = await rust(p, 900); zeg('pijl naar rechts', q === 9, q);
    await p.mouse.move(600, 300); await p.mouse.wheel(0, 700); q = await rust(p, 1200); zeg('scrollwiel', q === 10, q);
    await p.evaluate(() => NUNKI_ZOEKER.ga(99)); q = await rust(p, 3200); zeg('nog vrij', q === N + 1, await naam(p)); await foto(p, 'zoeker-vrij');
    // hoe lang duurt een frame terwijl je langs alles draait
    const ms = await p.evaluate(async () => { const el = NUNKI_ZOEKER.el.querySelector('canvas'), g = el.getContext('2d'), o = g.drawImage.bind(g); let t = [], bezig = 0, start = 0;
      g.drawImage = (...a) => { if (!bezig) { bezig = 1; start = performance.now(); queueMicrotask(() => { t.push(performance.now() - start); bezig = 0; }); } o(...a); };
      for (let i = 1; i <= 21; i += 2) { NUNKI_ZOEKER.ga(i); await new Promise(r => setTimeout(r, 750)); } delete g.drawImage; t.sort((a, b) => a - b); return [t.length, t.reduce((a, b) => a + b, 0) / t.length, t[Math.floor(t.length * .98)]]; });
    zeg('ms per frame, gemiddeld en 98%', ms[1] < 8, ms.map(x => x.toFixed(1)).join(' '));
    zeg('lus van de film speelt', await (async () => { await p.evaluate(n => NUNKI_ZOEKER.ga(n), nr('lieve-nunki')); await rust(p, 3000); return p.evaluate(() => { const v = document.querySelector('.zk-open video'); return v.classList.contains('aan') && v.currentTime > 0; }); })());
    await foto(p, 'zoeker-film');
    await p.locator('.zk-knop').first().click(); await p.waitForLoadState('load'); zeg('open gaat naar de wand', p.url().endsWith('/lieve-nunki/'), p.url());
    await p.goBack(); await p.waitForTimeout(900); zeg('terug: de naald staat nog goed', await pos(p) === nr('lieve-nunki'), await naam(p));
    await p.locator('.zk-taal').click(); await p.waitForTimeout(1200); zeg('engels, zelfde zender', p.url().includes('/en/') && await naam(p.frames().find(f => f !== p.mainFrame()) || p) === 'dear nunki', p.url());
    zeg('geen fouten', !p.fouten.length, p.fouten.join(' | '));
  },
  // elke zender heeft een eigen adres met zijn eigen kaart, en dat adres loopt mee
  async adres() {
    const mis = [], c = await browser.newContext({ ignoreHTTPSErrors: true });
    for (const z of Z) for (const l of ['', '/en']) {
      const pad = `${l}/zender/${z.slug}/`, r = await c.request.get(U + pad), h = await r.text(), van = q => (h.match(new RegExp(q + '[^>]*?(?:content|href)="([^"]*)"')) || [])[1] || '';
      const kaart = `/images/og${l}/${z.slug}.jpg`, og = await c.request.get(U + kaart);
      if (!r.ok() || !og.ok() || !van('property="og:image"').endsWith(kaart) || !van('property="og:url"').endsWith(pad) || !van('rel="canonical"').endsWith(`${l}/${z.slug}/`) || !h.includes(`data-nr="${nr(z.slug)}"`)) mis.push(pad);
    }
    zeg('elke zender: eigen adres, eigen kaart, canonical naar de wand', !mis.length, mis.join(', '));
    const p = await blad('/zender/patronen/'), pad = () => p.evaluate(() => location.pathname + location.hash); zeg('binnen op het adres van patronen', await naam(p) === 'patronen' && await pad() === '/zender/patronen/', await pad()); await foto(p, 'adres-patronen');
    await p.evaluate(n => NUNKI_ZOEKER.ga(n), nr('hart')); await rust(p, 3200); zeg('draaien: adres en taalknop gaan mee', await pad() === '/zender/hart/' && await p.locator('.zk-taal').getAttribute('href') === '/en/zender/hart/', await pad());
    await p.evaluate(() => NUNKI_ZOEKER.ga(99)); await rust(p, 3200); zeg('nog vrij: het gewone adres', await pad() === '/', await pad());
    const o = await blad('/#patronen'); await o.waitForTimeout(600); zeg('oude link met #: goede zender, nieuw adres', await naam(o) === 'patronen' && o.url() === U + '/zender/patronen/', o.url());
    await o.evaluate(() => { location.hash = 'cel'; }); await rust(o, 3200); zeg('en een # erachter typen werkt ook', await naam(o) === 'cel' && o.url() === U + '/zender/cel/', o.url());
    for (const l of ['', '/en']) { const k = await blad(l + '/zender/'); await k.waitForFunction(() => window.NUNKI_ZOEKER); zeg(l + '/zender/ zonder naam: naar huis', k.url() === U + l + '/' && await pos(k) === N && !k.fouten.length, k.url() + k.fouten.join(' | ')); }
    const f = await blad('/zender/patronen/?fbclid=x'); zeg('met een staartje van facebook', await naam(f) === 'patronen'); zeg('geen fouten', ![p, o, f].some(x => x.fouten.length), [p, o, f].flatMap(x => x.fouten).join(' | '));
  },
  // de radio: ruis na de eerste klik, langer naarmate je verder draait, en nooit vanzelf naar de lege zender
  async ruis() {
    const p = await blad('/'), tekst = () => p.locator('.zk-stem').textContent(), tik = () => p.locator('.zk-draai').click();
    // tel hoe lang het beeld door de ruis gaat en welke namen er langskomen
    const reis = doe => p.evaluate(doe).then(() => p.evaluate(async () => { const z = NUNKI_ZOEKER, n = z.el.querySelector('.zk-naam'), t = performance.now(), namen = new Set(); let eind = t; while (performance.now() - t < 5000) { await new Promise(requestAnimationFrame); namen.add(n.textContent); if (z.pos() % 1) eind = performance.now(); else if (performance.now() - eind > 500) break; } return { ms: Math.round(eind - t), namen: namen.size, eind: n.textContent }; }));
    zeg('voor de eerste klik', await tekst() === 'geluid aan'); await p.mouse.click(700, 720); await p.waitForTimeout(1400); zeg('na de eerste klik', await tekst() === 'geluid uit' && await pos(p) === N, await tekst());
    await tik(); zeg('eerste tik op de knop: een terug, niet naar nog vrij', await rust(p) === N - 1, await naam(p));
    // de shuffle: elke zender één keer, dan pas opnieuw. zonder de reis ertussen, dus met rust voor de ogen aan
    const s = await blad('/'); await s.emulateMedia({ reducedMotion: 'reduce' }); const rij = [await pos(s)]; for (let i = 0; i < N + 4; i++) { await s.locator('.zk-shuffle').click(); rij.push(await pos(s)); }
    zeg('shuffle: alle zenders één keer, dan opnieuw', new Set(rij.slice(0, N)).size === N && Math.max(...rij) <= N && rij.every((x, i) => !i || x !== rij[i - 1]) && rij.slice(1, N).some((x, i) => x !== rij[i] - 1), rij.join(' '));
    const kort = await reis(() => NUNKI_ZOEKER.ga(17)), lang = await reis(() => NUNKI_ZOEKER.ga(1));
    zeg('verder is langer, met meer flitsen', lang.ms > 2.5 * kort.ms && lang.namen > 6 && lang.eind === 'fable 5', JSON.stringify({ kort, lang }));
    
    await tik(); const e1 = await rust(p); await tik(); const e2 = await rust(p); zeg('op 1 keert de knop om, en gaat door', e1 === 2 && e2 === 3, e1 + ' ' + e2);
    await p.evaluate(n => NUNKI_ZOEKER.ga(n), N - 1); await rust(p, 4200); await tik(); const e3 = await rust(p); await tik(); const e4 = await rust(p); zeg('op de nieuwste keert hij ook om', e3 === N && e4 === N - 1, e3 + ' ' + e4);
    await p.locator('.zk-shuffle').click(); const ook = await rust(p, 4400); zeg('shuffle met de reis erbij', ook !== N - 1 && ook % 1 === 0, await naam(p));
    await p.locator('.zk-stem').click(); zeg('geluid uit', await tekst() === 'geluid aan'); await p.reload(); await p.waitForTimeout(1500); await p.mouse.click(700, 720); await p.waitForTimeout(500); zeg('en die blijft uit', await tekst() === 'geluid aan');
    await p.locator('.zk-stem').click(); await p.waitForTimeout(500); zeg('en weer aan', await tekst() === 'geluid uit' && !p.fouten.length, p.fouten.join(' | '));
    const e = await blad('/#' + Z[0].slug); await e.waitForTimeout(900); zeg('binnenkomen op de eerste zender', await pos(e) === 1 && !e.fouten.length, e.fouten.join(' | '));
  },
  async alle() {
    const p = await blad('/');
    for (let i = 1; i <= N; i++) { await p.evaluate(i => NUNKI_ZOEKER.ga(i, 1), i); await p.waitForTimeout(500); await foto(p, 'z' + String(i).padStart(2, '0')); }
    zeg('alle zenders getoond', !p.fouten.length, p.fouten.join(' | '));
  },
  // het geluid loopt mee met het beeld, op elke zender, en houdt niet op als de lus rond is
  async meeloop() {
    const lijst = Z.map((z, i) => [i + 1, z.slug]), scheef = [], mis = [];
    await Promise.all([0, 1, 2, 3].map(async deel => {
      const p = await blad('/'); await p.mouse.click(700, 720); await p.waitForTimeout(400);
      for (const [i, s] of lijst.filter((_, k) => k % 4 === deel)) {
        await p.evaluate(i => NUNKI_ZOEKER.ga(i, 300), i);
        const r = await p.waitForFunction(i => { const k = NUNKI_ZOEKER.klank(); return k && k.nr === i && k.zie >= 0 && k.staat === 'running'; }, i, { timeout: 9000 }).then(() => 1, () => 0);
        if (!r) { mis.push(s); continue; }
        await p.waitForTimeout(700); const [k, d] = await p.evaluate(i => [NUNKI_ZOEKER.klank(), document.querySelector('.zk-open video').duration], i);
        if (!k) { mis.push(s); continue; } let af = Math.abs(k.hoor - k.zie); af = Math.min(af, d - af); if (af > .15) scheef.push(s + ' ' + af.toFixed(2));
      }
      if (!deel) { // langer dan een lus blijven staan
        await p.evaluate(i => NUNKI_ZOEKER.ga(i, 300), nr('hart')); await p.waitForTimeout(13500); const k = await p.evaluate(() => NUNKI_ZOEKER.klank()); const af = k ? Math.abs(k.hoor - k.zie) : 9;
        zeg('hart klopt na twee rondes nog, gelijk met het beeld', k && k.nr === nr('hart') && Math.min(af, 5 - af) < .15, JSON.stringify(k));
        await p.mouse.move(600, 300); await p.mouse.wheel(0, 300); await p.waitForTimeout(60); zeg('en zwijgt zodra je draait', !(await p.evaluate(() => NUNKI_ZOEKER.klank())));
      }
      if (p.fouten.length) mis.push(p.fouten[0]);
    }));
    zeg('elke zender heeft geluid bij zijn lus', !mis.length, mis.join(', ')); zeg('en dat loopt gelijk met het beeld', !scheef.length, scheef.join(', '));
  },
  // elke zender heeft een lus, in de goede taal, en die speelt
  async lussen() {
    await Promise.all(['', '/en'].flatMap(l => [0, 1].map(async deel => {
      const p = await blad(l + '/'), stil = [];
      for (let i = 1 + deel; i <= N; i += 2) {
        await p.evaluate(i => NUNKI_ZOEKER.ga(i), i);
        const speelt = await p.waitForFunction(i => { const v = document.querySelector('.zk-open video'); return +v.dataset.nr === i && v.classList.contains('aan') && v.currentTime > .1; }, i, { timeout: 9000 }).then(() => 1, () => 0);
        if (!speelt) stil.push(Z[i - 1].slug);
      }
      zeg(`lussen spelen ${l || '/nl'} ${deel ? 'even' : 'oneven'}`, !stil.length && !p.fouten.length, [...stil, ...p.fouten].join(' | '));
    })));
    const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, ignoreHTTPSErrors: true, reducedMotion: 'reduce' }), p = await c.newPage(); await p.goto(U + '/#hart'); await p.waitForTimeout(2000);
    zeg('minder beweging: geen lus', await p.evaluate(() => !document.querySelector('.zk-open video').src));
  },
  async gids() {
    const p = await blad('/gids/'); await foto(p, 'gids', { fullPage: true });
    zeg('gids toont alles', await p.locator('ol li').count() === N);
    const maat = await p.evaluate(() => ({ w: document.documentElement.scrollWidth, smal: [...document.querySelectorAll('li b')].filter(b => b.scrollWidth > b.parentNode.clientWidth + 1).map(b => b.textContent) }));
    zeg('niets steekt uit', maat.w <= 1440 && !maat.smal.length, maat.smal.join(', '));
    await p.selectOption('#maker', 'opus'); await p.selectOption('#over', 'water'); zeg('opus over water', await p.locator('ol li').count() === 1, await p.locator('.telling').textContent()); await foto(p, 'gids-filter');
    zeg('keuze in het adres', p.url().includes('maker=opus') && p.url().includes('over=water'));
    await p.selectOption('#over', 'getal'); zeg('leeg: uitleg', await p.locator('.niets').isVisible()); await foto(p, 'gids-leeg');
    await p.locator('.niets button').click(); await p.fill('#zoek', 'brief'); zeg('zoeken op brief', await p.locator('ol li').count() === 2, await p.locator('ol li b').allTextContents());
    await p.reload(); await p.waitForTimeout(400); zeg('herladen houdt de keuze', await p.locator('ol li').count() === 2);
    const e = await blad('/en/gids/?maker=fable'); zeg('engelse gids', await e.locator('ol li').count() === Z.filter(z => z.maker === 'fable').length, await e.locator('h1').innerText().then(t => t.replace(/\s+/g, ' ').slice(0, 60))); await foto(e, 'gids-en');
    zeg('geen fouten', !p.fouten.length && !e.fouten.length, p.fouten.concat(e.fouten).join(' | '));
  },
  async film() {
    const p = await blad('/lieve-nunki/film/'); await foto(p, 'film');
    const t = () => p.evaluate(() => document.querySelector('video').currentTime);
    await p.evaluate(() => { document.querySelector('video').muted = true; }); await p.locator('.speel').click(); await p.waitForTimeout(2500); let a = await t(); zeg('speelt', a > .8, a.toFixed(2)); await foto(p, 'film-speelt');
    await p.locator('.speel').click(); a = await t(); await p.waitForTimeout(400); zeg('pauze', Math.abs(await t() - a) < .15);
    await p.locator('.strook button').nth(12).click(); await p.waitForTimeout(1200); a = await t(); zeg('beeldje springt', Math.abs(a - 30) < .3, a.toFixed(2)); await foto(p, 'film-storm');
    const k = await p.locator('.zk-draai').boundingBox(), cx = k.x + k.width / 2, cy = k.y + k.height / 2;
    await p.mouse.move(cx, cy - 45); await p.mouse.down(); for (let h = 0; h <= 360; h += 12) await p.mouse.move(cx + 45 * Math.sin(h * Math.PI / 180), cy - 45 * Math.cos(h * Math.PI / 180)); await p.mouse.up(); await p.waitForTimeout(1200);
    let b = await t(); zeg('een slag is tien seconden', Math.abs(b - a - 10) < .6, (b - a).toFixed(2)); await foto(p, 'film-gedraaid');
    await p.locator('.scenes button').nth(5).evaluate(e => e.click()); await p.waitForTimeout(1200); b = await t(); zeg('scene springt', Math.abs(b - 53) < .3, b.toFixed(2)); await foto(p, 'film-antwoord');
    const e = await blad('/en/lieve-nunki/film/'); await e.evaluate(() => document.querySelectorAll('.strook button')[4].click()); await e.waitForTimeout(1000); zeg('engelse ondertitel', await e.locator('.sub.aan').count() === 1, await e.locator('.sub').textContent()); await foto(e, 'film-en');
    zeg('geen fouten', !p.fouten.length && !e.fouten.length, p.fouten.concat(e.fouten).join(' | '));
  },
  // 'open de wand' is de klik die het geluid start (scripts/site/openen.js), op elke wand hetzelfde
  async geluid() {
    const stil = ['lieve-nunki'], rij = Z.filter(z => !z.naam).map(z => z.slug);
    const venster = p => p.frames().find(f => f !== p.mainFrame());
    const klank = f => f.evaluate(() => ({ knop: (k => k && !k.hidden ? k.textContent : '')(document.querySelector('.nunki-snd')), loopt: NUNKI.ctx.some(k => k.c.state === 'running') }));
    // hoe hard het in twee seconden hoogstens klinkt, in dB, achter de volumeknop van de site. blijft het stil,
    // dan luistert hij door tot vijf: haiku 5.5 zwijgt tot de pijltjestoets er is, en die kan in de drukte laat komen
    const sterkte = f => f.evaluate(async () => { const k = NUNKI.ctx[0], a = k.c.createAnalyser(), b = new Float32Array(a.fftSize = 8192); k.vol.connect(a); let m = 0; for (let i = 0; i < 20 || (!m && i < 50); i++) { await new Promise(r => setTimeout(r, 100)); a.getFloatTimeDomainData(b); m = Math.max(m, Math.sqrt(b.reduce((s, v) => s + v * v, 0) / b.length)); } return Math.round(20 * Math.log10(m || 1e-9)); });
    await Promise.all([0, 1, 2, 3].map(async () => {
      for (let s; (s = rij.shift());) {
        const p = await blad('/#' + s); await p.locator('.zk-knop:not(.zk-knop-2)').click(); await p.waitForTimeout(3500);
        const f = venster(p), hier = p.url().endsWith('/' + s + '/');
        if (stil.includes(s)) { zeg('zonder geluid: ' + s, hier && !f && !p.fouten.length, p.fouten.join(' | ')); await foto(p, 'wand-' + s); await p.context().close(); continue; }
        let k = await klank(f); const open = hier && k.loopt && k.knop === 'geluid uit', titel = await p.title() === await f.title(); if (s === 'zelfportret-opus-5-6-neiging') await f.locator('[data-naar=zien]').click(); const meet = sterkte(f); // daar klinkt alleen een vraag en een antwoord
        // adem en haiku 5.5 klinken pas als je beweegt of bladert
        for (let i = 0; i < 12; i++) await p.mouse.move(700 + 260 * Math.cos(i), 420 + 160 * Math.sin(i), { steps: 4 });
        await p.keyboard.press('ArrowRight'); const db = await meet; await foto(p, 'wand-' + s);
        await druk(p, f, '.nunki-snd'); await p.waitForTimeout(500); k = await klank(f); const uit = !k.loopt && k.knop === 'geluid aan'; await p.mouse.click(500, 500); await p.waitForTimeout(300); const blijft = !(await klank(f)).loopt;
        await druk(p, f, '.nunki-snd'); await p.waitForTimeout(400); k = await klank(f); const weer = k.loopt && k.knop === 'geluid uit';
        await p.goBack(); await p.waitForTimeout(700); const terug = !venster(p) && p.url().endsWith('/zender/' + s + '/') && await p.title() === 'nunkichannels';
        zeg('geluid ' + s, open && titel && db > -75 && uit && blijft && weer && terug && !p.fouten.length, db + ' dB ' + JSON.stringify({ open, titel, uit, blijft, weer, terug }) + p.fouten.join(' | ')); await p.context().close();
      }
    }));
  },
  // de knoppen rechtsboven: tekst die zegt wat een klik doet, op een telefoon naast het label
  async knoppen() {
    for (const s of ['hart', 'zelfportret-haiku-5-5', 'zelfportret-opus-5-6-luisteraar']) for (const smal of [false, true]) {
      const p = await blad('/' + s + '/', smal ? { width: 390, height: 844 } : undefined, smal), k = p.locator('.nunki-snd'), l = p.locator('.nunki-lng'), r = [await k.innerText()];
      await k.click(); await p.waitForTimeout(400); r.push(await k.innerText()); await k.click(); await p.waitForTimeout(400); r.push(await k.innerText()); r.push((await l.innerText()).trim());
      const past = await p.evaluate(() => { const v = q => document.querySelector(q).getBoundingClientRect(); return Math.round(v('.nunki-bar').left - v('.nunki-mark').right); }); await foto(p, 'knoppen-' + s + (smal ? '-tel' : ''));
      zeg('knoppen ' + s + (smal ? ' telefoon' : ''), r.join() === 'geluid aan,geluid uit,geluid aan,' + (smal ? 'en' : 'english') && past >= 4 && !p.fouten.length, r.join() + ' ruimte ' + past + p.fouten.join(' | ')); await p.context().close();
    }
  },
  // alleen de n blijft staan: na scrollen naar beneden, en anders na zes seconden stilte
  async balk() {
    const weg = p => p.evaluate(() => { const b = document.querySelector('.nunki-bar'), m = document.querySelector('.nunki-mark'), n = m.querySelector('.nm-name'), k = b.querySelector('.nunki-lng'), r = m.getBoundingClientRect();
      const o = +getComputedStyle(b).opacity, naam = getComputedStyle(n).display === 'none' ? 0 : n.getBoundingClientRect().width; return o < .02 && naam < 2 && r.width < 42 && getComputedStyle(k).pointerEvents === 'none' ? 'weg' : o > .98 && (innerWidth <= 600 || naam > 20) && getComputedStyle(k).pointerEvents === 'auto' ? 'er' : 'half ' + o + ' ' + naam; });
    // wachten tot het zo is, hoogstens zo lang: de wanden tekenen hier met acht tegelijk
    const tot = async (p, wat, ms = 3000) => { let w; for (const t = Date.now(); (w = await weg(p)) !== wat && Date.now() - t < ms;) await p.waitForTimeout(100); return w; };
    const rij = Z.flatMap(z => [[z.slug, false], [z.slug, true]]);
    const wand = async () => {
      for (let k; (k = rij.shift());) {
        const [s, smal] = k, p = await blad('/' + s + '/', smal ? { width: 390, height: 844 } : undefined, smal), r = [await tot(p, 'er')];
        r.push(await tot(p, 'weg', 9000)); if (!smal) await foto(p, 'balk-' + s); // stilte
        if (smal) await p.touchscreen.tap(330, 32); else await p.mouse.move(900, 40, { steps: 3 }); // een tik op de plek van de taalwissel haalt hem terug en wisselt niet
        r.push(await tot(p, 'er')); if (smal) { await p.waitForTimeout(500); r.push(await p.evaluate(() => document.documentElement.dataset.lang + (document.body.classList.contains('film') ? ' film' : ''))); }
        const kan = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight > 500);
        if (kan) { await p.evaluate(() => scrollBy(0, 420)); r.push(await tot(p, 'weg', 5000)); await p.evaluate(() => scrollBy(0, -60)); r.push(await tot(p, 'er')); }
        zeg('balk ' + s + (smal ? ' telefoon' : ''), kan && r.join() === (smal ? 'er,weg,er,nl,weg,er' : 'er,weg,er,weg,er') && !p.fouten.length, r.join() + (kan ? '' : ' (scrolt niet)') + p.fouten.join(' | ')); await p.context().close();
      }
    };
    // geluid en taal doen het nog als ze weg waren, met de muis erop blijven ze, en met Tab zie je waar je bent
    const klik = async () => {
      const p = await blad('/vuur/'), k = p.locator('.nunki-snd'), v = await k.boundingBox(), r = []; await p.mouse.move(700, 500); r.push(await tot(p, 'weg', 9000));
      await p.mouse.move(v.x + 20, v.y + 20, { steps: 4 }); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(500); r.push(await k.innerText()); await p.waitForTimeout(7500); r.push(await weg(p));
      await p.mouse.move(700, 500); r.push(await tot(p, 'weg', 9000)); await p.evaluate(() => scrollBy(0, 600)); await p.waitForTimeout(500); await k.evaluate(e => e.focus({ focusVisible: true })); r.push(await tot(p, 'er'));
      zeg('balk: klik, muis erop, focus', r.join() === 'weg,geluid uit,er,weg,er' && !p.fouten.length, r.join() + p.fouten.join(' | ')); await p.context().close();
    };
    const tik = async () => {
      const p = await blad('/adem/', { width: 390, height: 844 }, true), v = await p.locator('.nunki-snd').boundingBox(), x = v.x + v.width / 2, y = v.y + 20, r = []; r.push(await tot(p, 'weg', 9000));
      await p.touchscreen.tap(x, y); r.push(await tot(p, 'er'), await p.locator('.nunki-snd').innerText()); await p.waitForTimeout(600); await p.touchscreen.tap(x, y); await p.waitForTimeout(600); r.push(await p.locator('.nunki-snd').innerText());
      await foto(p, 'balk-tik'); zeg('balk: tik haalt terug, tweede tik drukt', r.join() === 'weg,er,geluid aan,geluid uit' && !p.fouten.length, r.join() + p.fouten.join(' | ')); await p.context().close();
    };
    // een gevonden hartje haalt de rij even terug, ook als je net gescrold hebt
    const nieuws = async () => {
      const p = await blad('/hart/'), r = []; await p.waitForTimeout(1200); await p.evaluate(() => scrollBy(0, 900)); r.push(await tot(p, 'weg')); await p.evaluate(() => hhShow('test')); r.push(await tot(p, 'er')); await p.evaluate(() => scrollBy(0, 40)); await p.waitForTimeout(600); r.push(await weg(p)); await foto(p, 'balk-nieuws'); r.push(await tot(p, 'weg', 7000));
      zeg('balk: iets nieuws', r.join() === 'weg,er,er,weg' && !p.fouten.length, r.join() + p.fouten.join(' | ')); await p.context().close();
    };
    await Promise.all([klik(), tik(), nieuws(), ...Array.from({ length: 8 }, wand)]);
  },
  // naar huis met het geluid erbij, waar je ook vandaan komt
  async thuis() {
    const venster = p => p.frames().find(f => f !== p.mainFrame()), hier = p => venster(p) || p.mainFrame();
    // in de drukte van de test komt de lus soms laat: wachten tot het klinkt, hoogstens negen seconden
    const radio = async (p, s, aan = true) => { await p.waitForTimeout(aan ? 1200 : 3600); for (let i = 0; aan && i < 39; i++) { if (await hier(p).evaluate(() => !!(window.NUNKI_ZOEKER && NUNKI_ZOEKER.klank())).catch(() => false)) break; await p.waitForTimeout(200); } const f = hier(p), k = await f.evaluate(() => ({ pos: NUNKI_ZOEKER.pos(), stem: NUNKI_ZOEKER.el.querySelector('.zk-stem').textContent, k: NUNKI_ZOEKER.klank() })); return { goed: k.pos === nr(s) && (aan ? !!k.k && k.k.staat === 'running' && k.k.nr === nr(s) && /uit|off/.test(k.stem) : !k.k && /aan|on$/.test(k.stem)), ...k, url: p.url().replace(U, '') }; };
    const open = async p => { await hier(p).locator('.zk-knop:not(.zk-knop-2)').click(); await p.waitForTimeout(2500); }, label = p => hier(p).locator('.nunki-mark').click();
    const klinkt = p => hier(p).evaluate(() => NUNKI.ctx.some(k => k.c.state === 'running')), meld = (n, k, extra = true) => zeg(n, k.goed && extra, JSON.stringify(k));
    await Promise.all([async () => {
      const p = await blad('/#hart'); await open(p); await label(p); let k = await radio(p, 'hart'); meld('label: terug op de homepage, met geluid', k, k.url === '/zender/hart/' && !venster(p));
      await open(p); for (let i = 0; i < 2; i++) { await hier(p).evaluate(() => scrollTo(0, 9e9)); await p.waitForTimeout(900); } await open(p); await label(p); k = await radio(p, 'zelfportret-claude'); meld('twee wanden verder: de naald gaat mee', k, k.url === '/zender/zelfportret-claude/');
      await open(p); await druk(p, hier(p), '.nunki-snd'); await label(p); k = await radio(p, 'zelfportret-claude', false); meld('uit op de wand is uit op de homepage', k, !p.fouten.length); await p.context().close();
    }, async () => {
      const p = await blad('/en/cel/'); await p.mouse.click(700, 420); await p.waitForTimeout(500); await label(p); let k = await radio(p, 'cel'); meld('rechtstreeks op een wand, dan naar huis', k, k.url === '/en/zender/cel/' && await p.title() === 'nunkichannels'); await foto(p, 'thuis-venster');
      await hier(p).evaluate(() => NUNKI_ZOEKER.ga(11)); k = await radio(p, 'hart'); meld('het adres volgt de naald', k, k.url === '/en/zender/hart/');
      await open(p); zeg('van daar een wand open, met geluid', await klinkt(p) && p.url().endsWith('/en/hart/') && p.frames().length === 2, p.url());
      await p.goBack(); k = await radio(p, 'hart'); meld('terug: de homepage, met geluid', k, k.url === '/en/zender/hart/'); await p.goBack(); await p.waitForTimeout(1500); zeg('nog eens terug: de eerste wand', p.url().endsWith('/en/cel/') && !venster(p) && await klinkt(p) && !p.fouten.length, p.url() + p.fouten.join(' | ')); await p.context().close();
    }, async () => {
      const p = await blad('/#vuur'); await p.mouse.click(700, 700); await p.waitForTimeout(800); await p.locator('.zk-taal').click(); let k = await radio(p, 'vuur'); meld('taalwissel op de homepage, met geluid', k, k.url === '/en/zender/vuur/');
      await open(p); await label(p); k = await radio(p, 'vuur'); meld('engelse wand, en naar huis', k, k.url === '/en/zender/vuur/'); await hier(p).locator('.zk-taal').click(); k = await radio(p, 'vuur'); meld('en weer nederlands', k, k.url === '/zender/vuur/' && !venster(p));
      await p.locator('.zk-thuis').click(); k = await radio(p, Z[N - 1].slug, false); zeg('nunkichannels op de homepage: naar de nieuwste, radio blijft aan', k.pos === N && k.stem === 'geluid uit' && !p.fouten.length, JSON.stringify(k) + p.fouten.join(' | ')); await p.context().close();
    }, async () => {
      // de radio uitgezet, daarna een wand met geluid: dan klinkt het thuis ook weer. en andersom: thuis aan is aan op de volgende wand
      const p = await blad('/#hart'), stem = () => hier(p).locator('.zk-stem').click(); await p.mouse.click(700, 700); await p.waitForTimeout(900); await stem(); const uit = await hier(p).evaluate(() => !NUNKI_ZOEKER.klank() && /aan$/.test(NUNKI_ZOEKER.el.querySelector('.zk-stem').textContent));
      await open(p); const wand = await klinkt(p); await label(p); let k = await radio(p, 'hart'); meld('radio uit, wand met geluid, naar huis: met geluid', k, uit && wand);
      await stem(); await p.reload(); await p.waitForTimeout(1500); await open(p); await p.goBack(); k = await radio(p, 'hart'); meld('hetzelfde na herladen, met de knop terug', k);
      await open(p); await druk(p, hier(p), '.nunki-snd'); await label(p); k = await radio(p, 'hart', false); await stem(); await open(p); zeg('uit op de wand, thuis weer aan: de volgende wand klinkt', k.goed && await klinkt(p) && !p.fouten.length, JSON.stringify(k) + p.fouten.join(' | ')); await p.context().close();
    }, async () => {
      let p = await blad('/gids/'); await p.locator('.thuis').click(); let k = await radio(p, Z[N - 1].slug, false); zeg('vanuit de gids', k.pos === N && k.stem === 'geluid uit' && k.url === '/', JSON.stringify(k)); await p.goBack(); await p.waitForTimeout(700); zeg('en terug naar de gids', p.url().endsWith('/gids/') && !venster(p) && !p.fouten.length, p.fouten.join(' | ')); await p.context().close();
      p = await blad('/lieve-nunki/film/'); await p.locator('.speel').click(); await p.waitForTimeout(1200); await p.locator('.zk-thuis').click(); k = await radio(p, 'lieve-nunki'); meld('vanuit de film, en die stopt', k, await p.evaluate(() => document.querySelector('video').paused) && !p.fouten.length); await p.context().close();
      p = await blad('/lieve-nunki/'); await label(p); k = await radio(p, 'lieve-nunki', false); zeg('vanaf een wand zonder geluid', k.pos === nr('lieve-nunki') && k.stem === 'geluid uit' && !p.fouten.length, JSON.stringify(k) + p.fouten.join(' | ')); await p.context().close();
    }].map(f => f()));
  },
  // van wand naar wand, de taal, uit blijft uit, en naar huis
  async wissel() {
    const venster = p => p.frames().find(f => f !== p.mainFrame());
    const klank = f => f.evaluate(() => ({ knop: (k => k && !k.hidden ? k.textContent : '')(document.querySelector('.nunki-snd')), loopt: NUNKI.ctx.some(k => k.c.state === 'running') }));
    let p = await blad('/#hart'); await p.locator('.zk-knop:not(.zk-knop-2)').click(); await p.waitForTimeout(2500);
    const verder = async () => { let f = venster(p); for (let i = 0; i < 2; i++) { await f.evaluate(() => scrollTo(0, 9e9)); await p.waitForTimeout(900); } await f.locator('.nunki-nav .zk-knop:not(.zk-knop-2)').click(); await p.waitForTimeout(3000); };
    await verder(); let k = await klank(venster(p)); zeg('volgende wand, met geluid', p.url().endsWith('/zelfportret-claude/') && k.loopt && p.frames().length === 2, p.url());
    await druk(p, venster(p), '.nunki-lng'); await p.waitForTimeout(3000); k = await klank(venster(p)); zeg('taalwissel, met geluid', p.url().endsWith('/en/zelfportret-claude/') && k.loopt && k.knop === 'sound off', p.url());
    await druk(p, venster(p), '.nunki-snd'); await verder(); k = await klank(venster(p)); zeg('uit blijft uit', p.url().endsWith('/en/zelfportret-fable-5-2/') && !k.loopt && k.knop === 'sound on', p.url());
    await p.goBack(); await p.goBack(); await p.waitForTimeout(2500); zeg('twee terug', p.url().endsWith('test/zelfportret-claude/') && await venster(p).title() === await p.title(), p.url());
    await p.reload(); await p.waitForTimeout(1500); await p.goBack(); await p.waitForTimeout(2500); zeg('herladen en dan terug', new URL(p.url()).pathname === '/hart/' && (await p.title()).startsWith('hart') && !p.fouten.length, p.url() + p.fouten.join(' | '));
    await (venster(p) || p).locator('.nunki-mark').click(); await p.waitForTimeout(1500); zeg('label gaat naar huis', new URL(p.url()).pathname === '/zender/hart/' && await (venster(p) || p).evaluate(() => !!document.querySelector('main [data-zoeker]')), p.url()); await p.context().close();
    // rechtstreeks op het adres: geluid bij de eerste aanraking. en de gids
    p = await blad('/hart/'); const voor = await klank(p); await p.mouse.click(700, 420); await p.waitForTimeout(600); k = await klank(p); zeg('rechtstreeks: bij de eerste klik', !voor.loopt && voor.knop === 'geluid aan' && k.loopt && k.knop === 'geluid uit'); await p.context().close();
    p = await blad('/gids/'); await p.locator('li a[href="/vuur/"]').click(); await p.waitForTimeout(2500); k = await klank(venster(p)); await p.goBack(); await p.waitForTimeout(700); zeg('vanuit de gids', k.loopt && p.url().endsWith('/gids/') && !venster(p) && !p.fouten.length); await p.context().close();
  },
  async voet() {
    { // van wie het origineel is: bij de zender, in de gids en onder de wand
      const link = 'https://x.com/kevin_t_ngo/status/2093500169723814093', p = await blad('/#zelfportret-fable-5'); await p.waitForTimeout(900); const b = p.locator('.zk-bron'), thuis = await b.isVisible() && await b.getAttribute('href') === link; await foto(p, 'herkomst');
      await p.evaluate(() => NUNKI_ZOEKER.ga(2)); await rust(p); const weg = !(await b.isVisible()); await p.goto(new URL('/gids/', p.url()).href); const gids = (await p.locator('li').last().innerText()).includes('Kevin Ngo');
      await p.goto(new URL('/zelfportret-fable-5/', p.url()).href); await p.waitForTimeout(600); for (let i = 0; i < 2; i++) { await p.evaluate(() => scrollTo(0, 1e7)); await p.waitForTimeout(800); } const onder = await p.locator('.nunki-herkomst a').getAttribute('href') === link; await p.evaluate(() => document.querySelector('.nunki-herkomst').scrollIntoView({ block: 'center' })); await p.waitForTimeout(500); await foto(p, 'herkomst-wand');
      zeg('herkomst van fable 5', thuis && weg && gids && onder && !p.fouten.length, JSON.stringify({ thuis, weg, gids, onder }) + p.fouten.join(' | ')); await p.context().close();
    }
    for (const s of ['vuur', 'hart', 'zelfportret-claude', 'lieve-nunki', 'zelfportret-opus-5-6-neiging']) {
      const p = await blad('/' + s + '/'); await p.waitForTimeout(600);
      await p.evaluate(() => scrollTo(0, 1e7)); await p.waitForTimeout(900); await p.evaluate(() => scrollTo(0, 1e7)); await p.waitForTimeout(900);
      const r = await p.evaluate(() => { const n = document.querySelector('.nunki-nav'); if (!n) return null; const b = n.getBoundingClientRect(); return { h: b.height, w: b.width, zicht: b.top < innerHeight, pos: window.NUNKI_ZOEKER && NUNKI_ZOEKER.pos(), breedte: document.documentElement.scrollWidth }; });
      zeg('voet onder ' + s, r && r.zicht && r.pos === nr(s) % N + 1 && r.breedte <= 1440, JSON.stringify(r)); await foto(p, 'voet-' + s);
      if (s === 'vuur') { const b = await p.evaluate(() => { const r = NUNKI_ZOEKER.el.querySelector('.zk-draai').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); await p.mouse.click(...b); zeg('knop onder de wand', await rust(p) === nr(s) + 2, await naam(p)); }
      zeg('  geen fouten', !p.fouten.length, p.fouten.join(' | ')); await p.context().close();
    }
  },
  async telefoon() {
    const vp = { width: 390, height: 844 };
    for (const [n, a] of [['zoeker', '/#zelfportret-sonnet-5-6'], ['zoeker-lang', '/#zelfportret-opus-5-6-luisteraar'], ['zoeker-film', '/#lieve-nunki'], ['gids', '/gids/'], ['film', '/lieve-nunki/film/'], ['voet', '/adem/'], ['wand', '/zelfportret-haiku-5-5/'], ['en', '/en/#lieve-nunki'], ['smal', '/#zelfportret-fable-5-2']]) {
      const p = await blad(a, n === 'smal' ? { width: 360, height: 740 } : vp, true); if (n === 'voet') { for (let i = 0; i < 3; i++) { await p.evaluate(() => scrollTo(0, 1e7)); await p.waitForTimeout(600); } }
      const w = await p.evaluate(() => document.documentElement.scrollWidth); zeg('telefoon ' + n, w <= (n === 'smal' ? 360 : 390) && !p.fouten.length, w + ' ' + p.fouten.join(' | ')); await foto(p, 'tel-' + n);
      if (n === 'zoeker') { await p.locator('.zk-draai').tap(); zeg('tik met de vinger: zoekt terug', await rust(p) === 16, await naam(p)); await p.locator('.zk-shuffle').tap(); zeg('shuffle met de vinger', await rust(p, 4400) !== 16, await naam(p)); }
      await p.context().close();
    }
    const l = await blad('/#hart', { width: 844, height: 390 }, true); await foto(l, 'tel-liggend'); const g = await blad('/#ringen', { width: 2200, height: 1200 }); await foto(g, 'groot'); const i = await blad('/#cel', { width: 820, height: 1180 }, true); await foto(i, 'ipad');
  },
};
const kies = alleen.length ? alleen : Object.keys(delen).filter(d => d !== 'alle');
const log = console.log;
await Promise.all(kies.map(async d => { try { await delen[d](); } catch (e) { zeg(d, false, String(e).split('\n')[0]); } }));
log(mis ? `${mis} fout` : 'alles goed'); await browser.close(); process.exit(mis ? 1 : 0);
