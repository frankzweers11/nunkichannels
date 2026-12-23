#!/usr/bin/env node
// Test alles buiten de wanden (zoeker, gids, filmspeler, voet onder een wand) in WebKit.
//
//   node scripts/test-site.mjs [--url https://nunkichannels.test] [--out .cache/test] [--alleen zoeker,lussen,gids,film,voet,telefoon]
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
  await p.goto(U + adres, { waitUntil: 'load' }); await p.waitForTimeout(700); return p;
}
const foto = (p, n, o = {}) => p.screenshot({ path: path.join(out, n + '.jpg'), type: 'jpeg', quality: 82, ...o });
const pos = p => p.evaluate(() => NUNKI_ZOEKER.pos());
const rust = async (p, ms = 1700) => { await p.waitForTimeout(ms); return pos(p); };
const naam = p => p.evaluate(() => NUNKI_ZOEKER.el.querySelector('.zk-naam').textContent);

const delen = {
  async zoeker() {
    const p = await blad('/');
    zeg('homepage staat op de nieuwste', await pos(p) === N, await naam(p)); zeg('adres blijft kaal', !(await p.evaluate(() => location.hash)));
    await foto(p, 'zoeker');
    const s = await p.locator('.zk-schaal').boundingBox();
    await p.mouse.move(700, s.y + 60); await p.mouse.down(); await p.mouse.move(760, s.y + 60, { steps: 6 }); await foto(p, 'zoeker-ruis'); await p.mouse.move(850, s.y + 60, { steps: 6 }); await p.mouse.up();
    let q = await rust(p); zeg('slepen draait terug en klikt vast', q < N && q % 1 === 0, q);
    const k = await p.locator('.zk-draai').boundingBox(), cx = k.x + k.width / 2, cy = k.y + k.height / 2;
    await p.locator('.zk-draai').click(); let q2 = await rust(p); zeg('tik op de knop: de volgende', q2 === q + 1, q2);
    await p.mouse.move(cx + 50, cy); await p.mouse.down(); for (let a = 0; a <= 130; a += 8) await p.mouse.move(cx + 50 * Math.cos(a * Math.PI / 180), cy - 50 * Math.sin(a * Math.PI / 180)); await p.mouse.up();
    q = await rust(p); zeg('knop linksom: een terug', q === q2 - 1, q);
    await p.locator('.zk-balk a').nth(7).click(); q = await rust(p); zeg('kleur aanklikken springt', q === 8 && await naam(p) === 'patronen', await naam(p)); await foto(p, 'zoeker-patronen');
    zeg('adres volgt', await p.evaluate(() => location.hash) === '#patronen');
    await p.keyboard.press('ArrowRight'); q = await rust(p, 900); zeg('pijl naar rechts', q === 9, q);
    await p.mouse.move(600, 300); await p.mouse.wheel(0, 700); q = await rust(p, 1200); zeg('scrollwiel', q === 10, q);
    await p.evaluate(() => NUNKI_ZOEKER.ga(99)); q = await rust(p, 2000); zeg('nog vrij', q === N + 1, await naam(p)); await foto(p, 'zoeker-vrij');
    // hoe lang duurt een frame terwijl je langs alles draait
    const ms = await p.evaluate(async () => { const el = NUNKI_ZOEKER.el.querySelector('canvas'), g = el.getContext('2d'), o = g.drawImage.bind(g); let t = [], bezig = 0, start = 0;
      g.drawImage = (...a) => { if (!bezig) { bezig = 1; start = performance.now(); queueMicrotask(() => { t.push(performance.now() - start); bezig = 0; }); } o(...a); };
      for (let i = 1; i <= 21; i += 2) { NUNKI_ZOEKER.ga(i); await new Promise(r => setTimeout(r, 750)); } delete g.drawImage; t.sort((a, b) => a - b); return [t.length, t.reduce((a, b) => a + b, 0) / t.length, t[Math.floor(t.length * .98)]]; });
    zeg('ms per frame, gemiddeld en 98%', ms[1] < 8, ms.map(x => x.toFixed(1)).join(' '));
    zeg('lus van de film speelt', await (async () => { await p.evaluate(n => NUNKI_ZOEKER.ga(n), nr('lieve-nunki')); await rust(p, 3000); return p.evaluate(() => { const v = document.querySelector('.zk-open video'); return v.classList.contains('aan') && v.currentTime > 0; }); })());
    await foto(p, 'zoeker-film');
    await p.locator('.zk-knop').first().click(); await p.waitForLoadState('load'); zeg('open gaat naar de wand', p.url().endsWith('/lieve-nunki/'), p.url());
    await p.goBack(); await p.waitForTimeout(900); zeg('terug: de naald staat nog goed', await pos(p) === nr('lieve-nunki'), await naam(p));
    await p.locator('.zk-taal').click(); await p.waitForTimeout(1200); zeg('engels, zelfde zender', p.url().includes('/en/') && await naam(p) === 'dear nunki', p.url());
    zeg('geen fouten', !p.fouten.length, p.fouten.join(' | '));
  },
  async alle() {
    const p = await blad('/');
    for (let i = 1; i <= N; i++) { await p.evaluate(i => NUNKI_ZOEKER.ga(i, 1), i); await p.waitForTimeout(500); await foto(p, 'z' + String(i).padStart(2, '0')); }
    zeg('alle zenders getoond', !p.fouten.length, p.fouten.join(' | '));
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
  async voet() {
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
    for (const [n, a] of [['zoeker', '/#zelfportret-sonnet-5-6'], ['zoeker-lang', '/#zelfportret-opus-5-6-luisteraar'], ['zoeker-film', '/#lieve-nunki'], ['gids', '/gids/'], ['film', '/lieve-nunki/film/'], ['voet', '/adem/'], ['en', '/en/#lieve-nunki']]) {
      const p = await blad(a, vp, true); if (n === 'voet') { for (let i = 0; i < 3; i++) { await p.evaluate(() => scrollTo(0, 1e7)); await p.waitForTimeout(600); } }
      const w = await p.evaluate(() => document.documentElement.scrollWidth); zeg('telefoon ' + n, w <= 390 && !p.fouten.length, w + ' ' + p.fouten.join(' | ')); await foto(p, 'tel-' + n);
      if (n === 'zoeker') { await p.locator('.zk-draai').tap(); zeg('tik met de vinger', await rust(p) === 18, await naam(p)); }
      await p.context().close();
    }
    const l = await blad('/#hart', { width: 844, height: 390 }, true); await foto(l, 'tel-liggend'); const g = await blad('/#ringen', { width: 2200, height: 1200 }); await foto(g, 'groot'); const i = await blad('/#cel', { width: 820, height: 1180 }, true); await foto(i, 'ipad');
  },
};
const kies = alleen.length ? alleen : Object.keys(delen).filter(d => d !== 'alle');
const log = console.log;
await Promise.all(kies.map(async d => { try { await delen[d](); } catch (e) { zeg(d, false, String(e).split('\n')[0]); } }));
log(mis ? `${mis} fout` : 'alles goed'); await browser.close(); process.exit(mis ? 1 : 0);
