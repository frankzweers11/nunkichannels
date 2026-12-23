// Maakt van losse zoekerpagina's de OG-kaarten. scripts/zenders.py roept dit aan:
//
//   node scripts/kaarten.mjs <map met 0.html, 1.html, ...> <aantal> <breedte> <hoogte>
//
// Naast elke pagina komt een png op anderhalve grootte; zenders.py verkleint die.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [map, n, w, h] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: process.env.NUNKI_CHROME, args: ['--hide-scrollbars', '--force-color-profile=srgb'] });
const c = await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1.5 });
let i = 0;
await Promise.all([1, 2, 3, 4].map(async () => {
  const p = await c.newPage();
  while (i < +n) {
    const k = i++;
    await p.goto(pathToFileURL(path.join(map, k + '.html')).href, { waitUntil: 'load' });
    await p.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map(m => m.decode())]));
    // Chrome geeft heel soms een half getekend beeld: pas goed als twee foto's gelijk zijn
    let vorig = null, foto = await p.screenshot();
    for (let keer = 0; keer < 6 && !(vorig && vorig.equals(foto)); keer++) { vorig = foto; await p.waitForTimeout(60); foto = await p.screenshot(); }
    fs.writeFileSync(path.join(map, k + '.png'), foto);
  }
}));
await b.close();
