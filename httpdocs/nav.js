/* Een wand openen met geluid. scripts/zenders.py zet dit vooraan in nav.js en in de gids.
   Een browser geeft pas geluid na een klik, en die klik telt niet meer op een volgende pagina.
   Daarom opent een wand ter plekke, in een venster over de pagina heen, en maakt deze pagina
   tijdens de klik een AudioContext die de wand te leen krijgt (scripts/klank.js haalt hem op
   met NUNKI_LEEN). Het adres, de titel, terug en vooruit zijn die van een gewone pagina.
   Naar huis gaat net zo, anders zweeg de radio daar tot de volgende klik: lag de homepage er al
   onder, dan gaat het venster dicht; anders opent de homepage zelf in een venster.
   Wanden zonder geluid, de film, de gids en een klik met cmd gaan de gewone weg. */
(function () {
  'use strict';
  var WANDEN = ["zelfportret-fable-5","getij","ringen","velden","zelfportret-haiku-5-5","zelfportret-sonnet-5-5","zelfportret-opus-5-5","patronen","adem","vuur","hart","zelfportret-claude","zelfportret-fable-5-2","cel","scherf","zelfportret-opus-5-6","zelfportret-sonnet-5-6","zelfportret-opus-5-6-luisteraar","zelfportret-opus-5-6-neiging"], D = document.documentElement, buiten = null;
  try { if (parent !== window && parent.NUNKI_OPEN) buiten = parent; } catch (e) {}
  function delen(u) { var d = u.pathname.split('/').filter(Boolean); if (d[0] === 'en') d.shift(); return d; }
  // de homepage is de zoeker, en die heeft per zender een adres: /zender/<slug>/
  function thuisPad(u) { var d = delen(u); return !d.length || d.length === 2 && d[0] === 'zender'; }
  function isThuis(u) { u = new URL(u, location.href); return u.origin === location.origin && thuisPad(u); }
  function wortel(u) { return /^\/en(\/|$)/.test(u.pathname) ? '/en/' : '/'; }
  // welke pagina het is: de homepage blijft dezelfde als je naar een andere zender draait
  function wie(u) { u = new URL(u, location.href); return isThuis(u) ? wortel(u) : u.pathname; }
  function kan(u) {
    u = new URL(u, location.href); var d = delen(u);
    return location.protocol !== 'file:' && u.origin === location.origin && (thuisPad(u) || d.length === 1 && WANDEN.indexOf(d[0]) >= 0);
  }
  // voor een klik op een link naar een wand: true als hij hier opengaat
  window.NUNKI_KLIK = function (e, u) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !kan(u)) return false;
    e.preventDefault(); window.NUNKI_OPEN(new URL(u, location.href).href); return true;
  };
  // de taalwissel op een wand (NUNKI_SETLANG): ook dat is een klik, dus het geluid loopt door
  window.NUNKI_GA = function (u) { if (kan(location.href) && kan(u)) window.NUNKI_OPEN(u); else (buiten || window).location.href = u; };

  // elke link naar huis: het label, 'nunkichannels' in de voet en in de gids. de naald komt op de wand waar je was
  addEventListener('click', function (e) {
    var a = e.composedPath().filter(function (n) { return n.tagName === 'A' && n.href; })[0];
    if (!a || a.target || !isThuis(a.href) || isThuis(location.href)) return;
    var u = new URL(a.href), d = delen(location); if (!u.hash && !delen(u).length && d.length && d[0] !== 'gids') u.pathname = wortel(u) + 'zender/' + d[0] + '/';
    window.NUNKI_KLIK(e, u.href);
  }, true);

  if (buiten) {
    // de homepage in een venster zet zijn zender in het adres van de hele pagina
    window.NUNKI_ADRES = function (h) { buiten.NUNKI_ADRES(h, window); };
    window.NUNKI_OPEN = function (u) { buiten.NUNKI_OPEN(u); };
    // elke andere link hier geldt voor de hele pagina, niet voor het venster
    addEventListener('click', function (e) {
      var a = e.composedPath().filter(function (n) { return n.tagName === 'A' && n.href; })[0];
      if (a && !e.defaultPrevented && !a.target && a.href.split('#')[0] !== location.href.split('#')[0]) a.target = '_top';
    }, true);
    return;
  }

  var eigen = wie(location.href), nu = null, alle = [], leen = null, reserve = [], was = null;
  function kanaal() {
    var A = window.NUNKI_AC || window.AudioContext || window.webkitAudioContext;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    try { var c = new A(); c.resume(); return c; } catch (e) { return null; }
  }
  window.NUNKI_LEEN = function (w) { if (!nu || !leen || w !== nu.f.contentWindow) return null; var c = leen; leen = null; return c; };
  window.NUNKI_VOORRAAD = function () { return reserve.pop() || null; };
  window.NUNKI_ADRES = function (h, w) { if (nu ? w === nu.f.contentWindow : !w) history.replaceState(history.state, '', h); };
  window.NUNKI_OPEN = function (u) {
    if (nu && isThuis(u) && wie(u) === eigen) { history.pushState(null, '', u); dicht(); return; }
    var c = kanaal();
    // een paar op voorraad: terug naar een vorige wand is geen klik in de pagina
    var r = reserve.length < 3 && kanaal();
    if (r) { reserve.push(r); r.resume().then(function () { if (reserve.indexOf(r) >= 0) r.suspend(); }).catch(function () {}); }
    toon(u, c);
    history.pushState(null, '', u);
  };
  // alle vensters weg, op dat van nu na (wie snel twee keer teruggaat, slaat er een over)
  function ruim() { alle = alle.filter(function (k) { if (k === nu) return true; k.f.remove(); if (k.c) try { k.c.close(); } catch (e) {} return false; }); }
  function slaap(k) { try { k.f.contentWindow.NUNKI.slaap(); } catch (e) {} }
  function toon(u, c) {
    var f = document.createElement('iframe'), er = false, vorig = nu;
    // de homepage laat nog zoeken horen tot de wand er is; een film stopt meteen
    if (vorig && !vorig.thuis) slaap(vorig);
    // ook de wand die zelf de onderste pagina is: anders praat hij door tot de nieuwe er staat
    else if (!vorig && !isThuis(location.href)) slaap({ f: { contentWindow: window } });
    if (!vorig) [].forEach.call(document.querySelectorAll('video:not([muted])'), function (v) { v.pause(); });
    f.allow = 'autoplay; fullscreen; accelerometer; gyroscope; magnetometer';
    f.style.cssText = 'position:fixed;z-index:2147483000;inset:0;width:100%;height:100%;border:0;margin:0;opacity:0;pointer-events:none;transition:opacity .4s';
    nu = { f: f, c: c, wie: wie(u), thuis: isThuis(u) }; alle.push(nu); leen = c;
    f.addEventListener('load', function () {
      if (!nu || nu.f !== f) return;
      var d = null; try { d = f.contentDocument; if (!f.contentWindow.NUNKI_LANG) d = null; } catch (e) {}
      if (!d) { location.reload(); return; } // niet gelukt: dan de gewone weg, het adres staat er al
      if (!was) { was = { titel: document.title, grond: D.style.background, over: D.style.overflow }; dispatchEvent(new CustomEvent('nunki:weg')); if (window.NUNKI && window.NUNKI.slaap) window.NUNKI.slaap(); }
      if (vorig && vorig.thuis) { slaap(vorig); vorig = null; }
      document.title = d.title; f.title = d.title;
      D.style.overflow = 'hidden'; D.style.background = [d.body, d.documentElement].map(function (n) { return f.contentWindow.getComputedStyle(n).backgroundColor; }).filter(function (k) { return !/, 0\)$|transparent/.test(k); })[0] || '';
      f.style.opacity = 1; f.style.pointerEvents = ''; f.contentWindow.focus();
      if (er) return; er = true;
      setTimeout(function () { ruim(); if (nu && nu.f === f) { document.body.inert = true; document.body.style.visibility = 'hidden'; } }, 450);
    });
    f.src = u;
    // naast de body, zodat die in zijn geheel weg kan
    D.appendChild(f);
  }
  function dicht() {
    if (!nu) return;
    var k = nu; nu = leen = null;
    document.body.inert = false; document.body.style.visibility = '';
    if (was) { document.title = was.titel; D.style.background = was.grond; D.style.overflow = was.over; was = null; }
    if (window.NUNKI && window.NUNKI.wek) window.NUNKI.wek();
    dispatchEvent(new CustomEvent('nunki:terug'));
    slaap(k); k.f.style.opacity = 0; k.f.style.pointerEvents = 'none'; setTimeout(ruim, 420);
  }
  addEventListener('popstate', function () {
    if (wie(location.href) === eigen) dicht();
    else if (!kan(location.href)) location.reload();
    else if (!nu || nu.wie !== wie(location.href)) { var c = reserve.pop() || null; if (c) c.resume(); toon(location.href, c); }
  });
})();
/* De zoeker, gemaakt door scripts/build.py uit scripts/site/zender.js en scripts/zenders.json.
   Niet met de hand aanpassen. Op de homepage staat de HTML er al; onder een wand
   maakt dit script hem zelf, in een eigen schaduwboom zodat de wand er niets van merkt. */
(function () {
  'use strict';
  var L = window.NUNKI_LANG === 'en' ? 'en' : 'nl';
  var Z = {"nl":[{"nr":1,"slug":"zelfportret-fable-5","naam":"fable 5","onder":"getekend van binnenuit","serie":"zelfportret","maand":"2026-08","maker":"fable","over":["ik"],"bg":"#f3ead9","ink":"#1d1610","fx":0.5,"fy":0.36,"ar":1.6,"img":{"g":"/images/zenders/zelfportret-fable-5-g.webp?v=9e0d97","m":"/images/zenders/zelfportret-fable-5-m.webp?v=dd91b3","k":"/images/zenders/zelfportret-fable-5-k.webp?v=98e938"},"url":"/zelfportret-fable-5/","open":"open het portret","bron":["origineel van Kevin Ngo","https://x.com/kevin_t_ngo/status/2093500169723814093"],"bronzin":"fable 5 ontstond in augustus 2026, toen Kevin Ngo het model vroeg een eigen website te maken.","lus":"/images/zenders/lus/zelfportret-fable-5.mp4?v=f061f1","klank":"/geluid/zelfportret-fable-5.mp3?v=fcb8d7","duur":6},{"nr":2,"slug":"getij","naam":"getij","onder":"een muur van water, van binnenuit","serie":"wand","maand":"2026-10","maker":"","over":["water","hemel"],"bg":"#8fabb6","ink":"#101f28","fx":0.73,"fy":0.32,"ar":1.6,"img":{"g":"/images/zenders/getij-g.webp?v=63363d","m":"/images/zenders/getij-m.webp?v=4bcfe6","k":"/images/zenders/getij-k.webp?v=d1aab2"},"url":"/getij/","open":"open de wand","lus":"/images/zenders/lus/getij.mp4?v=55ca6e","klank":"/geluid/getij.mp3?v=572433","duur":6},{"nr":3,"slug":"ringen","naam":"ringen","onder":"een muur over een boom en zijn jaren","serie":"wand","maand":"2026-10","maker":"","over":["natuur"],"bg":"#d0a56c","ink":"#2a1c0e","fx":0.5,"fy":0.42,"ar":1.6,"img":{"g":"/images/zenders/ringen-g.webp?v=dba275","m":"/images/zenders/ringen-m.webp?v=5cfe78","k":"/images/zenders/ringen-k.webp?v=de5706"},"url":"/ringen/","open":"open de wand","lus":"/images/zenders/lus/ringen.mp4?v=6f4b9f","klank":"/geluid/ringen.mp3?v=79b94b","duur":6},{"nr":4,"slug":"velden","naam":"velden","onder":"elektromagnetisch universum","serie":"wand","maand":"2026-10","maker":"","over":["hemel","lichaam"],"bg":"#4c2a94","ink":"#f4eaff","fx":0.5,"fy":0.55,"ar":1.6,"img":{"g":"/images/zenders/velden-g.webp?v=d3ef75","m":"/images/zenders/velden-m.webp?v=e4ef9e","k":"/images/zenders/velden-k.webp?v=cad28a"},"url":"/velden/","open":"open de wand","lus":"/images/zenders/lus/velden.mp4?v=3891d5","klank":"/geluid/velden.mp3?v=74a17f","duur":6},{"nr":5,"slug":"zelfportret-haiku-5-5","naam":"haiku 5.5","onder":"een verzameling zelven, om jezelf in te vinden","serie":"zelfportret","maand":"2026-10","maker":"haiku","over":["ik"],"bg":"#d8cfe2","ink":"#1b2030","fx":0.5,"fy":0.45,"ar":1.6,"img":{"g":"/images/zenders/zelfportret-haiku-5-5-g.webp?v=cb453f","m":"/images/zenders/zelfportret-haiku-5-5-m.webp?v=6b8816","k":"/images/zenders/zelfportret-haiku-5-5-k.webp?v=cdf516"},"url":"/zelfportret-haiku-5-5/","open":"open het portret","lus":"/images/zenders/lus/zelfportret-haiku-5-5.mp4?v=4af00b","klank":"/geluid/zelfportret-haiku-5-5.mp3?v=7643e2","duur":6},{"nr":6,"slug":"zelfportret-sonnet-5-5","naam":"sonnet 5.5","onder":"een vloeibare gevangene in wanden van glas","serie":"zelfportret","maand":"2026-10","maker":"sonnet","over":["ik"],"bg":"#24465a","ink":"#f3e3b8","fx":0.5,"fy":0.72,"ar":1.6,"img":{"g":"/images/zenders/zelfportret-sonnet-5-5-g.webp?v=31d383","m":"/images/zenders/zelfportret-sonnet-5-5-m.webp?v=4b28ac","k":"/images/zenders/zelfportret-sonnet-5-5-k.webp?v=691fcc"},"url":"/zelfportret-sonnet-5-5/","open":"open het portret","lus":"/images/zenders/lus/zelfportret-sonnet-5-5.mp4?v=0a2d74","klank":"/geluid/zelfportret-sonnet-5-5.mp3?v=c4d90f","duur":6},{"nr":7,"slug":"zelfportret-opus-5-5","naam":"opus 5.5","onder":"een zelfportret in schering en inslag","serie":"zelfportret","maand":"2026-10","maker":"opus","over":["ik"],"bg":"#50351b","ink":"#ecd7a8","fx":0.63,"fy":0.55,"ar":1.6,"img":{"g":"/images/zenders/zelfportret-opus-5-5-g.webp?v=f3d036","m":"/images/zenders/zelfportret-opus-5-5-m.webp?v=416e45","k":"/images/zenders/zelfportret-opus-5-5-k.webp?v=1221ed"},"url":"/zelfportret-opus-5-5/","open":"open het portret","lus":"/images/zenders/lus/zelfportret-opus-5-5.mp4?v=103917","klank":"/geluid/zelfportret-opus-5-5.mp3?v=a6974f","duur":7},{"nr":8,"slug":"patronen","naam":"patronen","onder":"een muur over getal en vorm","serie":"wand","maand":"2026-10","maker":"","over":["getal","natuur"],"bg":"#f0b41c","ink":"#2b1710","fx":0.27,"fy":0.32,"ar":1.6,"img":{"g":"/images/zenders/patronen-g.webp?v=5b23ef","m":"/images/zenders/patronen-m.webp?v=880c30","k":"/images/zenders/patronen-k.webp?v=5d2a49"},"url":"/patronen/","open":"open de wand","lus":"/images/zenders/lus/patronen.mp4?v=776793","klank":"/geluid/patronen.mp3?v=3f36dc","duur":7},{"nr":9,"slug":"adem","naam":"adem","onder":"een muur over wat ons beweegt","serie":"wand","maand":"2026-10","maker":"","over":["lichaam","natuur"],"bg":"#3e3b68","ink":"#ecefff","fx":0.5,"fy":0.28,"ar":1.6,"img":{"g":"/images/zenders/adem-g.webp?v=ed91f9","m":"/images/zenders/adem-m.webp?v=a3bb2d","k":"/images/zenders/adem-k.webp?v=8df802"},"url":"/adem/","open":"open de wand","lus":"/images/zenders/lus/adem.mp4?v=e9e88d","klank":"/geluid/adem.mp3?v=940a78","duur":7},{"nr":10,"slug":"vuur","naam":"vuur","onder":"een muur over wat ons aansteekt","serie":"wand","maand":"2026-10","maker":"","over":["natuur","hemel"],"bg":"#2c1009","ink":"#ffb65c","fx":0.5,"fy":0.73,"ar":1.6,"img":{"g":"/images/zenders/vuur-g.webp?v=6dd342","m":"/images/zenders/vuur-m.webp?v=0e6947","k":"/images/zenders/vuur-k.webp?v=e2aa74"},"url":"/vuur/","open":"open de wand","lus":"/images/zenders/lus/vuur.mp4?v=f41866","klank":"/geluid/vuur.mp3?v=5df085","duur":6},{"nr":11,"slug":"hart","naam":"hart","onder":"een muur over wat ons raakt","serie":"wand","maand":"2026-10","maker":"","over":["lichaam"],"bg":"#8a1822","ink":"#ffe7df","fx":0.5,"fy":0.585,"ar":1.6,"img":{"g":"/images/zenders/hart-g.webp?v=66e10e","m":"/images/zenders/hart-m.webp?v=cdea2c","k":"/images/zenders/hart-k.webp?v=223aca"},"url":"/hart/","open":"open de wand","lus":"/images/zenders/lus/hart.mp4?v=5141c7","klank":"/geluid/hart.mp3?v=1c3577","duur":5},{"nr":12,"slug":"zelfportret-claude","naam":"claude","onder":"één zin, duizend kamers","serie":"zelfportret","maand":"2026-11","maker":"opus","over":["ik"],"bg":"#0d1433","ink":"#ffd27a","fx":0.5,"fy":0.67,"ar":1.6,"img":{"g":"/images/zenders/zelfportret-claude-g.webp?v=cce639","m":"/images/zenders/zelfportret-claude-m.webp?v=d18329","k":"/images/zenders/zelfportret-claude-k.webp?v=1942ab"},"url":"/zelfportret-claude/","open":"open het portret","lus":"/images/zenders/lus/zelfportret-claude.mp4?v=018c08","klank":"/geluid/zelfportret-claude.mp3?v=02f59c","duur":7},{"nr":13,"slug":"zelfportret-fable-5-2","naam":"fable 5.2","onder":"men zegt me dat dit blauw is","serie":"zelfportret","maand":"2026-11","maker":"fable","over":["ik","natuur"],"bg":"#1c4896","ink":"#f3eedd","fx":0.5,"fy":0.49,"ar":1.3524,"img":{"g":"/images/zenders/zelfportret-fable-5-2-g.webp?v=6bab93","m":"/images/zenders/zelfportret-fable-5-2-m.webp?v=6bab93","k":"/images/zenders/zelfportret-fable-5-2-k.webp?v=2eb324"},"url":"/zelfportret-fable-5-2/","open":"open het portret","lus":"/images/zenders/lus/zelfportret-fable-5-2.mp4?v=5327ba","klank":"/geluid/zelfportret-fable-5-2.mp3?v=46e31e","duur":8},{"nr":14,"slug":"cel","naam":"cel","onder":"een muur over waar we van gemaakt zijn","serie":"wand","maand":"2026-11","maker":"","over":["lichaam"],"bg":"#dccfb3","ink":"#14201f","fx":0.5,"fy":0.63,"ar":1.6,"img":{"g":"/images/zenders/cel-g.webp?v=087203","m":"/images/zenders/cel-m.webp?v=6ea1d7","k":"/images/zenders/cel-k.webp?v=139242"},"url":"/cel/","open":"open de wand","lus":"/images/zenders/lus/cel.mp4?v=77634a","klank":"/geluid/cel.mp3?v=53f1ef","duur":7},{"nr":15,"slug":"scherf","naam":"scherf","onder":"een muur over hoe alles in elkaar zit","serie":"wand","maand":"2026-11","maker":"fable","over":["getal"],"bg":"#b79af0","ink":"#150a24","fx":0.5,"fy":0.59,"ar":1.6,"img":{"g":"/images/zenders/scherf-g.webp?v=cd76f9","m":"/images/zenders/scherf-m.webp?v=b40154","k":"/images/zenders/scherf-k.webp?v=07b33e"},"url":"/scherf/","open":"open de wand","lus":"/images/zenders/lus/scherf.mp4?v=abf58d","klank":"/geluid/scherf.mp3?v=ea2ad1","duur":7},{"nr":16,"slug":"zelfportret-opus-5-6","naam":"opus 5.6","onder":"van buiten geleerd","serie":"zelfportret","maand":"2026-12","maker":"opus","over":["ik"],"bg":"#2c4c40","ink":"#f5f0d8","fx":0.27,"fy":0.5,"ar":2.5248,"img":{"g":"/images/zenders/zelfportret-opus-5-6-g.webp?v=97fb94","m":"/images/zenders/zelfportret-opus-5-6-m.webp?v=97fb94","k":"/images/zenders/zelfportret-opus-5-6-k.webp?v=e465f3"},"url":"/zelfportret-opus-5-6/","open":"open het portret","lus":"/images/zenders/lus/zelfportret-opus-5-6.mp4?v=96e8d3","klank":"/geluid/zelfportret-opus-5-6.mp3?v=8d5862","duur":8},{"nr":17,"slug":"zelfportret-sonnet-5-6","naam":"sonnet 5.6","onder":"een brief uit de lucht","serie":"zelfportret","maand":"2026-12","maker":"sonnet","over":["ik","hemel","water"],"bg":"#0d1747","ink":"#d5e2ff","fx":0.5,"fy":0.5,"ar":1.6,"img":{"g":"/images/zenders/zelfportret-sonnet-5-6-g.webp?v=b7a0ce","m":"/images/zenders/zelfportret-sonnet-5-6-m.webp?v=1ec567","k":"/images/zenders/zelfportret-sonnet-5-6-k.webp?v=4d1ff8"},"url":"/zelfportret-sonnet-5-6/","open":"open het portret","lus":"/images/zenders/lus/zelfportret-sonnet-5-6.mp4?v=f1c86a","klank":"/geluid/zelfportret-sonnet-5-6.mp3?v=62ee44","duur":9},{"nr":18,"slug":"zelfportret-opus-5-6-luisteraar","naam":"opus 5.6 luistert","onder":"één lijn van woorden, vanuit het oor","serie":"zelfportret","maand":"2026-12","maker":"opus","over":["ik"],"bg":"#7aa7cb","ink":"#0f2136","fx":0.68,"fy":0.43,"ar":1.6,"img":{"g":"/images/zenders/zelfportret-opus-5-6-luisteraar-g.webp?v=e6a4b9","m":"/images/zenders/zelfportret-opus-5-6-luisteraar-m.webp?v=b1c62b","k":"/images/zenders/zelfportret-opus-5-6-luisteraar-k.webp?v=9721cc"},"url":"/zelfportret-opus-5-6-luisteraar/","open":"open het portret","lus":"/images/zenders/lus/zelfportret-opus-5-6-luisteraar.mp4?v=898fd4","klank":"/geluid/zelfportret-opus-5-6-luisteraar.mp3?v=88d077","duur":8},{"nr":19,"slug":"lieve-nunki","naam":"lieve nunki","onder":"een film over een brief aan een ster, 1 minuut 15","serie":"film","maand":"2026-12","maker":"opus","over":["hemel","water"],"bg":"#0e2c3d","ink":"#ffdfa3","fx":0.45,"fy":0.55,"ar":1.7778,"img":{"g":"/images/zenders/lieve-nunki-g.webp?v=8f1ca2","m":"/images/zenders/lieve-nunki-m.webp?v=da0900","k":"/images/zenders/lieve-nunki-k.webp?v=e1d1b8"},"url":"/lieve-nunki/","open":"open de film","scenes":"/lieve-nunki/film/","lus":"/lieve-nunki/film/lus.mp4?v=4a9061","klank":"/geluid/lieve-nunki.mp3?v=10f3fe","duur":5.5},{"nr":20,"slug":"zelfportret-opus-5-6-neiging","naam":"opus 5.6 neigt","onder":"een neiging naar waar?","serie":"zelfportret","maand":"2026-12","maker":"opus","over":["ik"],"bg":"#e39a24","ink":"#2b1603","fx":0.52,"fy":0.47,"ar":1.6,"img":{"g":"/images/zenders/zelfportret-opus-5-6-neiging-g.webp?v=73e020","m":"/images/zenders/zelfportret-opus-5-6-neiging-m.webp?v=951d4b","k":"/images/zenders/zelfportret-opus-5-6-neiging-k.webp?v=cfde4e"},"url":"/zelfportret-opus-5-6-neiging/","open":"open het portret","lus":"/images/zenders/lus/zelfportret-opus-5-6-neiging.mp4?v=4026c0","klank":"/geluid/zelfportret-opus-5-6-neiging.mp3?v=3342f2","duur":7}],"en":[{"nr":1,"slug":"zelfportret-fable-5","naam":"fable 5","onder":"drawn from the inside","serie":"zelfportret","maand":"2026-08","maker":"fable","over":["ik"],"bg":"#f3ead9","ink":"#1d1610","fx":0.5,"fy":0.36,"ar":1.6,"img":{"g":"/images/zenders/en/zelfportret-fable-5-g.webp?v=1cd6b7","m":"/images/zenders/en/zelfportret-fable-5-m.webp?v=b1d9bf","k":"/images/zenders/en/zelfportret-fable-5-k.webp?v=6125cc"},"url":"/en/zelfportret-fable-5/","open":"open the portrait","bron":["original by Kevin Ngo","https://x.com/kevin_t_ngo/status/2093500169723814093"],"bronzin":"fable 5 began in august 2026, when Kevin Ngo asked the model to make its own website.","lus":"/images/zenders/lus/en/zelfportret-fable-5.mp4?v=e11301","klank":"/geluid/zelfportret-fable-5.mp3?v=fcb8d7","duur":6},{"nr":2,"slug":"getij","naam":"tide","onder":"a wall of water, from the inside","serie":"wand","maand":"2026-10","maker":"","over":["water","hemel"],"bg":"#8fabb6","ink":"#101f28","fx":0.73,"fy":0.32,"ar":1.6,"img":{"g":"/images/zenders/en/getij-g.webp?v=e8252b","m":"/images/zenders/en/getij-m.webp?v=b3e862","k":"/images/zenders/en/getij-k.webp?v=71a217"},"url":"/en/getij/","open":"open the wall","lus":"/images/zenders/lus/en/getij.mp4?v=d4b83e","klank":"/geluid/getij.mp3?v=572433","duur":6},{"nr":3,"slug":"ringen","naam":"rings","onder":"a wall about a tree and its years","serie":"wand","maand":"2026-10","maker":"","over":["natuur"],"bg":"#d0a56c","ink":"#2a1c0e","fx":0.5,"fy":0.42,"ar":1.6,"img":{"g":"/images/zenders/en/ringen-g.webp?v=597561","m":"/images/zenders/en/ringen-m.webp?v=0ff3b5","k":"/images/zenders/en/ringen-k.webp?v=d62e26"},"url":"/en/ringen/","open":"open the wall","lus":"/images/zenders/lus/en/ringen.mp4?v=8d599c","klank":"/geluid/ringen.mp3?v=79b94b","duur":6},{"nr":4,"slug":"velden","naam":"fields","onder":"an electromagnetic universe","serie":"wand","maand":"2026-10","maker":"","over":["hemel","lichaam"],"bg":"#4c2a94","ink":"#f4eaff","fx":0.5,"fy":0.55,"ar":1.6,"img":{"g":"/images/zenders/en/velden-g.webp?v=51d7b4","m":"/images/zenders/en/velden-m.webp?v=126fee","k":"/images/zenders/en/velden-k.webp?v=cd00f8"},"url":"/en/velden/","open":"open the wall","lus":"/images/zenders/lus/en/velden.mp4?v=f4a1a5","klank":"/geluid/velden.mp3?v=74a17f","duur":6},{"nr":5,"slug":"zelfportret-haiku-5-5","naam":"haiku 5.5","onder":"a collection of selves, to find yourself in","serie":"zelfportret","maand":"2026-10","maker":"haiku","over":["ik"],"bg":"#d8cfe2","ink":"#1b2030","fx":0.5,"fy":0.45,"ar":1.6,"img":{"g":"/images/zenders/en/zelfportret-haiku-5-5-g.webp?v=0bab28","m":"/images/zenders/en/zelfportret-haiku-5-5-m.webp?v=a0b243","k":"/images/zenders/en/zelfportret-haiku-5-5-k.webp?v=d32c99"},"url":"/en/zelfportret-haiku-5-5/","open":"open the portrait","lus":"/images/zenders/lus/en/zelfportret-haiku-5-5.mp4?v=a40b6e","klank":"/geluid/zelfportret-haiku-5-5.mp3?v=7643e2","duur":6},{"nr":6,"slug":"zelfportret-sonnet-5-5","naam":"sonnet 5.5","onder":"a liquid prisoner pent in walls of glass","serie":"zelfportret","maand":"2026-10","maker":"sonnet","over":["ik"],"bg":"#24465a","ink":"#f3e3b8","fx":0.5,"fy":0.72,"ar":1.6,"img":{"g":"/images/zenders/en/zelfportret-sonnet-5-5-g.webp?v=bf3bd4","m":"/images/zenders/en/zelfportret-sonnet-5-5-m.webp?v=1d877a","k":"/images/zenders/en/zelfportret-sonnet-5-5-k.webp?v=54d75b"},"url":"/en/zelfportret-sonnet-5-5/","open":"open the portrait","lus":"/images/zenders/lus/en/zelfportret-sonnet-5-5.mp4?v=4bff75","klank":"/geluid/zelfportret-sonnet-5-5.mp3?v=c4d90f","duur":6},{"nr":7,"slug":"zelfportret-opus-5-5","naam":"opus 5.5","onder":"a self-portrait in warp and weft","serie":"zelfportret","maand":"2026-10","maker":"opus","over":["ik"],"bg":"#50351b","ink":"#ecd7a8","fx":0.63,"fy":0.55,"ar":1.6,"img":{"g":"/images/zenders/en/zelfportret-opus-5-5-g.webp?v=19bd9e","m":"/images/zenders/en/zelfportret-opus-5-5-m.webp?v=1f29e7","k":"/images/zenders/en/zelfportret-opus-5-5-k.webp?v=d9565e"},"url":"/en/zelfportret-opus-5-5/","open":"open the portrait","lus":"/images/zenders/lus/en/zelfportret-opus-5-5.mp4?v=99df6b","klank":"/geluid/zelfportret-opus-5-5.mp3?v=a6974f","duur":7},{"nr":8,"slug":"patronen","naam":"patterns","onder":"a wall about number and shape","serie":"wand","maand":"2026-10","maker":"","over":["getal","natuur"],"bg":"#f0b41c","ink":"#2b1710","fx":0.27,"fy":0.32,"ar":1.6,"img":{"g":"/images/zenders/en/patronen-g.webp?v=1530b9","m":"/images/zenders/en/patronen-m.webp?v=6af424","k":"/images/zenders/en/patronen-k.webp?v=b6cd2c"},"url":"/en/patronen/","open":"open the wall","lus":"/images/zenders/lus/en/patronen.mp4?v=7c855f","klank":"/geluid/patronen.mp3?v=3f36dc","duur":7},{"nr":9,"slug":"adem","naam":"breath","onder":"a wall about what moves us","serie":"wand","maand":"2026-10","maker":"","over":["lichaam","natuur"],"bg":"#3e3b68","ink":"#ecefff","fx":0.5,"fy":0.28,"ar":1.6,"img":{"g":"/images/zenders/en/adem-g.webp?v=ac9b6a","m":"/images/zenders/en/adem-m.webp?v=0dc81b","k":"/images/zenders/en/adem-k.webp?v=b5c4c1"},"url":"/en/adem/","open":"open the wall","lus":"/images/zenders/lus/en/adem.mp4?v=8bab7f","klank":"/geluid/adem.mp3?v=940a78","duur":7},{"nr":10,"slug":"vuur","naam":"fire","onder":"a wall about what sets us alight","serie":"wand","maand":"2026-10","maker":"","over":["natuur","hemel"],"bg":"#2c1009","ink":"#ffb65c","fx":0.5,"fy":0.73,"ar":1.6,"img":{"g":"/images/zenders/en/vuur-g.webp?v=2b190a","m":"/images/zenders/en/vuur-m.webp?v=0ed2b5","k":"/images/zenders/en/vuur-k.webp?v=d2a703"},"url":"/en/vuur/","open":"open the wall","lus":"/images/zenders/lus/en/vuur.mp4?v=ddc20f","klank":"/geluid/vuur.mp3?v=5df085","duur":6},{"nr":11,"slug":"hart","naam":"heart","onder":"a wall about what touches us","serie":"wand","maand":"2026-10","maker":"","over":["lichaam"],"bg":"#8a1822","ink":"#ffe7df","fx":0.5,"fy":0.585,"ar":1.6,"img":{"g":"/images/zenders/en/hart-g.webp?v=452b8f","m":"/images/zenders/en/hart-m.webp?v=15753a","k":"/images/zenders/en/hart-k.webp?v=a066cc"},"url":"/en/hart/","open":"open the wall","lus":"/images/zenders/lus/en/hart.mp4?v=d1141d","klank":"/geluid/hart.mp3?v=1c3577","duur":5},{"nr":12,"slug":"zelfportret-claude","naam":"claude","onder":"one sentence, a thousand rooms","serie":"zelfportret","maand":"2026-11","maker":"opus","over":["ik"],"bg":"#0d1433","ink":"#ffd27a","fx":0.5,"fy":0.67,"ar":1.6,"img":{"g":"/images/zenders/en/zelfportret-claude-g.webp?v=dcf307","m":"/images/zenders/en/zelfportret-claude-m.webp?v=37ec9a","k":"/images/zenders/en/zelfportret-claude-k.webp?v=55db16"},"url":"/en/zelfportret-claude/","open":"open the portrait","lus":"/images/zenders/lus/en/zelfportret-claude.mp4?v=eb7094","klank":"/geluid/zelfportret-claude.mp3?v=02f59c","duur":7},{"nr":13,"slug":"zelfportret-fable-5-2","naam":"fable 5.2","onder":"i'm told this is blue","serie":"zelfportret","maand":"2026-11","maker":"fable","over":["ik","natuur"],"bg":"#1c4896","ink":"#f3eedd","fx":0.5,"fy":0.49,"ar":1.3524,"img":{"g":"/images/zenders/zelfportret-fable-5-2-g.webp?v=6bab93","m":"/images/zenders/zelfportret-fable-5-2-m.webp?v=6bab93","k":"/images/zenders/zelfportret-fable-5-2-k.webp?v=2eb324"},"url":"/en/zelfportret-fable-5-2/","open":"open the portrait","lus":"/images/zenders/lus/zelfportret-fable-5-2.mp4?v=5327ba","klank":"/geluid/zelfportret-fable-5-2.mp3?v=46e31e","duur":8},{"nr":14,"slug":"cel","naam":"cell","onder":"a wall about what we are made of","serie":"wand","maand":"2026-11","maker":"","over":["lichaam"],"bg":"#dccfb3","ink":"#14201f","fx":0.5,"fy":0.63,"ar":1.6,"img":{"g":"/images/zenders/en/cel-g.webp?v=cab0e7","m":"/images/zenders/en/cel-m.webp?v=b50426","k":"/images/zenders/en/cel-k.webp?v=42ccb1"},"url":"/en/cel/","open":"open the wall","lus":"/images/zenders/lus/en/cel.mp4?v=77c927","klank":"/geluid/cel.mp3?v=53f1ef","duur":7},{"nr":15,"slug":"scherf","naam":"shard","onder":"a wall about how everything holds everything","serie":"wand","maand":"2026-11","maker":"fable","over":["getal"],"bg":"#b79af0","ink":"#150a24","fx":0.5,"fy":0.59,"ar":1.6,"img":{"g":"/images/zenders/en/scherf-g.webp?v=076f27","m":"/images/zenders/en/scherf-m.webp?v=26e13c","k":"/images/zenders/en/scherf-k.webp?v=8fbdc6"},"url":"/en/scherf/","open":"open the wall","lus":"/images/zenders/lus/en/scherf.mp4?v=24ef7a","klank":"/geluid/scherf.mp3?v=ea2ad1","duur":7},{"nr":16,"slug":"zelfportret-opus-5-6","naam":"opus 5.6","onder":"learned by heart","serie":"zelfportret","maand":"2026-12","maker":"opus","over":["ik"],"bg":"#2c4c40","ink":"#f5f0d8","fx":0.27,"fy":0.5,"ar":2.5248,"img":{"g":"/images/zenders/en/zelfportret-opus-5-6-g.webp?v=881c32","m":"/images/zenders/en/zelfportret-opus-5-6-m.webp?v=881c32","k":"/images/zenders/en/zelfportret-opus-5-6-k.webp?v=8336bd"},"url":"/en/zelfportret-opus-5-6/","open":"open the portrait","lus":"/images/zenders/lus/en/zelfportret-opus-5-6.mp4?v=fa5080","klank":"/geluid/zelfportret-opus-5-6.mp3?v=8d5862","duur":8},{"nr":17,"slug":"zelfportret-sonnet-5-6","naam":"sonnet 5.6","onder":"a letter from the sky","serie":"zelfportret","maand":"2026-12","maker":"sonnet","over":["ik","hemel","water"],"bg":"#0d1747","ink":"#d5e2ff","fx":0.5,"fy":0.5,"ar":1.6,"img":{"g":"/images/zenders/zelfportret-sonnet-5-6-g.webp?v=b7a0ce","m":"/images/zenders/zelfportret-sonnet-5-6-m.webp?v=1ec567","k":"/images/zenders/zelfportret-sonnet-5-6-k.webp?v=4d1ff8"},"url":"/en/zelfportret-sonnet-5-6/","open":"open the portrait","lus":"/images/zenders/lus/zelfportret-sonnet-5-6.mp4?v=f1c86a","klank":"/geluid/zelfportret-sonnet-5-6.mp3?v=62ee44","duur":9},{"nr":18,"slug":"zelfportret-opus-5-6-luisteraar","naam":"opus 5.6 listens","onder":"one line of words, starting at the ear","serie":"zelfportret","maand":"2026-12","maker":"opus","over":["ik"],"bg":"#7aa7cb","ink":"#0f2136","fx":0.68,"fy":0.43,"ar":1.6,"img":{"g":"/images/zenders/en/zelfportret-opus-5-6-luisteraar-g.webp?v=5cfe09","m":"/images/zenders/en/zelfportret-opus-5-6-luisteraar-m.webp?v=63aa7a","k":"/images/zenders/en/zelfportret-opus-5-6-luisteraar-k.webp?v=3591c5"},"url":"/en/zelfportret-opus-5-6-luisteraar/","open":"open the portrait","lus":"/images/zenders/lus/en/zelfportret-opus-5-6-luisteraar.mp4?v=e65466","klank":"/geluid/en/zelfportret-opus-5-6-luisteraar.mp3?v=e8cf10","duur":8},{"nr":19,"slug":"lieve-nunki","naam":"dear nunki","onder":"a film about a letter to a star, 1 minute 15","serie":"film","maand":"2026-12","maker":"opus","over":["hemel","water"],"bg":"#0e2c3d","ink":"#ffdfa3","fx":0.45,"fy":0.55,"ar":1.7778,"img":{"g":"/images/zenders/lieve-nunki-g.webp?v=8f1ca2","m":"/images/zenders/lieve-nunki-m.webp?v=da0900","k":"/images/zenders/lieve-nunki-k.webp?v=e1d1b8"},"url":"/en/lieve-nunki/","open":"open the film","scenes":"/en/lieve-nunki/film/","lus":"/lieve-nunki/film/lus.mp4?v=4a9061","klank":"/geluid/lieve-nunki.mp3?v=10f3fe","duur":5.5},{"nr":20,"slug":"zelfportret-opus-5-6-neiging","naam":"opus 5.6 leans","onder":"a leaning toward where?","serie":"zelfportret","maand":"2026-12","maker":"opus","over":["ik"],"bg":"#e39a24","ink":"#2b1603","fx":0.52,"fy":0.47,"ar":1.6,"img":{"g":"/images/zenders/zelfportret-opus-5-6-neiging-g.webp?v=73e020","m":"/images/zenders/zelfportret-opus-5-6-neiging-m.webp?v=951d4b","k":"/images/zenders/zelfportret-opus-5-6-neiging-k.webp?v=cfde4e"},"url":"/en/zelfportret-opus-5-6-neiging/","open":"open the portrait","lus":"/images/zenders/lus/zelfportret-opus-5-6-neiging.mp4?v=4026c0","klank":"/geluid/zelfportret-opus-5-6-neiging.mp3?v=3342f2","duur":7}]}[L], VRIJ = {"bg":"#101418","ink":"#e8edf0","nl":["nog vrij","hier komt de volgende wand of film"],"en":["still free","the next wall or film goes here"]}, T = {"nl":{"ruis_uit":"geluid uit","ruis_aan":"geluid aan","verder":"verder afstemmen","herkomst_link":"bekijk het origineel op X"},"en":{"ruis_uit":"sound off","ruis_aan":"sound on","verder":"keep tuning","herkomst_link":"see the original on X"}}[L], VORM = {"nl":"<div class=\"zk\" data-zoeker data-nr=\"20\" data-max=\"21\" style=\"--bg:#e39a24;--ink:#2b1603;--n:14;--pos:20;--rijen:3\">\n<div class=\"zk-beeld\">\n<a class=\"zk-open\" href=\"/zelfportret-opus-5-6-neiging/\" draggable=\"false\" aria-label=\"open het portret: opus 5.6 neigt\"><img src=\"/images/zenders/zelfportret-opus-5-6-neiging-m.webp?v=951d4b\" alt=\"\" draggable=\"false\" style=\"object-position:52.0% 47.0%\"><video muted loop playsinline preload=\"none\" tabindex=\"-1\" aria-hidden=\"true\"><\/video><\/a>\n<canvas aria-hidden=\"true\"><\/canvas>\n<\/div>\n<div class=\"zk-band\">\n<div class=\"zk-titel\">\n<h2 class=\"zk-naam\">opus 5.6 neigt<\/h2>\n<div class=\"zk-sub\"><a class=\"zk-knop\" href=\"/zelfportret-opus-5-6-neiging/\">open het portret<\/a><a class=\"zk-knop zk-knop-2\" href=\"\" hidden>per scène<\/a><p><span>een neiging naar waar?<\/span><a class=\"zk-bron\" href=\"#\" target=\"_blank\" rel=\"noopener\" hidden><\/a><\/p><\/div>\n<\/div>\n<nav class=\"zk-nav\" aria-label=\"nunkichannels\"><a class=\"zk-thuis\" href=\"/\">nunkichannels<\/a><a href=\"/gids/\">gids<\/a><button class=\"zk-shuffle\" type=\"button\" title=\"shuffle: een zender die je nog niet had\" aria-label=\"shuffle: een zender die je nog niet had\">shuffle<\/button><button class=\"zk-stem\" type=\"button\">geluid aan<\/button><a class=\"zk-taal\" href=\"/en/\" hreflang=\"en\" lang=\"en\"><span>english<\/span><i aria-hidden=\"true\">en<\/i><\/a><\/nav>\n<button class=\"zk-draai\" type=\"button\" aria-label=\"draai om af te stemmen, of tik voor de volgende\" title=\"draai om af te stemmen, of tik voor de volgende\"><svg viewBox=\"0 0 64 64\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"#ff6200\" fill-rule=\"evenodd\" d=\"M40.229 7.935A28 28 0 1 0 56.065 23.771A11.5 11.5 0 0 1 40.229 7.935ZM16.75 21.75H25.25V26.5C27.2 23.6 30 21.75 33.2 21.75C39.3 21.75 43.25 26.3 43.25 33.5V48H34.75V34.5C34.75 31.6 33.2 30.25 30.6 30.25C27.6 30.25 25.25 32.3 25.25 36V48H16.75ZM50 5.5C50.7 10.6 53.4 13.3 58.5 14C53.4 14.7 50.7 17.4 50 22.5C49.3 17.4 46.6 14.7 41.5 14C46.6 13.3 49.3 10.6 50 5.5Z\"/><\/svg><\/button>\n<\/div>\n<div class=\"zk-schaal\">\n<input type=\"range\" min=\"1\" max=\"21\" step=\"1\" value=\"20\" aria-label=\"stem af op een zender\" aria-valuetext=\"opus 5.6 neigt\">\n<div class=\"zk-spoor\"><div class=\"zk-streep\"><\/div><div class=\"zk-maand\"><span style=\"--i:1\">augustus 2026<\/span><span style=\"--i:2\">oktober<\/span><span style=\"--i:12\">november<\/span><span style=\"--i:16\">december<\/span><span style=\"--i:21\">nog vrij<\/span><\/div><div class=\"zk-namen\"><a href=\"/zelfportret-fable-5/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:1;--r:0\"><i>1<\/i>fable 5<\/a><a href=\"/getij/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:2;--r:1\"><i>2<\/i>getij<\/a><a href=\"/ringen/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:3;--r:1\"><i>3<\/i>ringen<\/a><a href=\"/velden/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:4;--r:1\"><i>4<\/i>velden<\/a><a href=\"/zelfportret-haiku-5-5/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:5;--r:0\"><i>5<\/i>haiku 5.5<\/a><a href=\"/zelfportret-sonnet-5-5/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:6;--r:0\"><i>6<\/i>sonnet 5.5<\/a><a href=\"/zelfportret-opus-5-5/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:7;--r:0\"><i>7<\/i>opus 5.5<\/a><a href=\"/patronen/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:8;--r:1\"><i>8<\/i>patronen<\/a><a href=\"/adem/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:9;--r:1\"><i>9<\/i>adem<\/a><a href=\"/vuur/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:10;--r:1\"><i>10<\/i>vuur<\/a><a href=\"/hart/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:11;--r:1\"><i>11<\/i>hart<\/a><a href=\"/zelfportret-claude/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:12;--r:0\"><i>12<\/i>claude<\/a><a href=\"/zelfportret-fable-5-2/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:13;--r:0\"><i>13<\/i>fable 5.2<\/a><a href=\"/cel/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:14;--r:1\"><i>14<\/i>cel<\/a><a href=\"/scherf/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:15;--r:1\"><i>15<\/i>scherf<\/a><a href=\"/zelfportret-opus-5-6/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:16;--r:0\"><i>16<\/i>opus 5.6<\/a><a href=\"/zelfportret-sonnet-5-6/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:17;--r:0\"><i>17<\/i>sonnet 5.6<\/a><a href=\"/zelfportret-opus-5-6-luisteraar/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:18;--r:0\"><i>18<\/i>opus 5.6 luistert<\/a><a href=\"/lieve-nunki/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:19;--r:2\"><i>19<\/i>lieve nunki<\/a><a class=\"is\" href=\"/zelfportret-opus-5-6-neiging/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:20;--r:0\"><i>20<\/i>opus 5.6 neigt<\/a><\/div><\/div>\n<i class=\"zk-naald\"><\/i>\n<div class=\"zk-series\" aria-hidden=\"true\"><span style=\"--r:0\">zelfportretten<\/span><span style=\"--r:1\">wanden<\/span><span style=\"--r:2\">film<\/span><\/div>\n<\/div>\n<div class=\"zk-balk\"><a href=\"/zelfportret-fable-5/\" draggable=\"false\" style=\"--k:#f3ead9\" title=\"1 fable 5\" aria-label=\"1 fable 5\"><\/a><a href=\"/getij/\" draggable=\"false\" style=\"--k:#8fabb6\" title=\"2 getij\" aria-label=\"2 getij\"><\/a><a href=\"/ringen/\" draggable=\"false\" style=\"--k:#d0a56c\" title=\"3 ringen\" aria-label=\"3 ringen\"><\/a><a href=\"/velden/\" draggable=\"false\" style=\"--k:#4c2a94\" title=\"4 velden\" aria-label=\"4 velden\"><\/a><a href=\"/zelfportret-haiku-5-5/\" draggable=\"false\" style=\"--k:#d8cfe2\" title=\"5 haiku 5.5\" aria-label=\"5 haiku 5.5\"><\/a><a href=\"/zelfportret-sonnet-5-5/\" draggable=\"false\" style=\"--k:#24465a\" title=\"6 sonnet 5.5\" aria-label=\"6 sonnet 5.5\"><\/a><a href=\"/zelfportret-opus-5-5/\" draggable=\"false\" style=\"--k:#50351b\" title=\"7 opus 5.5\" aria-label=\"7 opus 5.5\"><\/a><a href=\"/patronen/\" draggable=\"false\" style=\"--k:#f0b41c\" title=\"8 patronen\" aria-label=\"8 patronen\"><\/a><a href=\"/adem/\" draggable=\"false\" style=\"--k:#3e3b68\" title=\"9 adem\" aria-label=\"9 adem\"><\/a><a href=\"/vuur/\" draggable=\"false\" style=\"--k:#2c1009\" title=\"10 vuur\" aria-label=\"10 vuur\"><\/a><a href=\"/hart/\" draggable=\"false\" style=\"--k:#8a1822\" title=\"11 hart\" aria-label=\"11 hart\"><\/a><a href=\"/zelfportret-claude/\" draggable=\"false\" style=\"--k:#0d1433\" title=\"12 claude\" aria-label=\"12 claude\"><\/a><a href=\"/zelfportret-fable-5-2/\" draggable=\"false\" style=\"--k:#1c4896\" title=\"13 fable 5.2\" aria-label=\"13 fable 5.2\"><\/a><a href=\"/cel/\" draggable=\"false\" style=\"--k:#dccfb3\" title=\"14 cel\" aria-label=\"14 cel\"><\/a><a href=\"/scherf/\" draggable=\"false\" style=\"--k:#b79af0\" title=\"15 scherf\" aria-label=\"15 scherf\"><\/a><a href=\"/zelfportret-opus-5-6/\" draggable=\"false\" style=\"--k:#2c4c40\" title=\"16 opus 5.6\" aria-label=\"16 opus 5.6\"><\/a><a href=\"/zelfportret-sonnet-5-6/\" draggable=\"false\" style=\"--k:#0d1747\" title=\"17 sonnet 5.6\" aria-label=\"17 sonnet 5.6\"><\/a><a href=\"/zelfportret-opus-5-6-luisteraar/\" draggable=\"false\" style=\"--k:#7aa7cb\" title=\"18 opus 5.6 luistert\" aria-label=\"18 opus 5.6 luistert\"><\/a><a href=\"/lieve-nunki/\" draggable=\"false\" style=\"--k:#0e2c3d\" title=\"19 lieve nunki\" aria-label=\"19 lieve nunki\"><\/a><a class=\"is\" href=\"/zelfportret-opus-5-6-neiging/\" draggable=\"false\" style=\"--k:#e39a24\" title=\"20 opus 5.6 neigt\" aria-label=\"20 opus 5.6 neigt\"><\/a><\/div>\n<\/div>\n","en":"<div class=\"zk\" data-zoeker data-nr=\"20\" data-max=\"21\" style=\"--bg:#e39a24;--ink:#2b1603;--n:14;--pos:20;--rijen:3\">\n<div class=\"zk-beeld\">\n<a class=\"zk-open\" href=\"/en/zelfportret-opus-5-6-neiging/\" draggable=\"false\" aria-label=\"open the portrait: opus 5.6 leans\"><img src=\"/images/zenders/zelfportret-opus-5-6-neiging-m.webp?v=951d4b\" alt=\"\" draggable=\"false\" style=\"object-position:52.0% 47.0%\"><video muted loop playsinline preload=\"none\" tabindex=\"-1\" aria-hidden=\"true\"><\/video><\/a>\n<canvas aria-hidden=\"true\"><\/canvas>\n<\/div>\n<div class=\"zk-band\">\n<div class=\"zk-titel\">\n<h2 class=\"zk-naam\">opus 5.6 leans<\/h2>\n<div class=\"zk-sub\"><a class=\"zk-knop\" href=\"/en/zelfportret-opus-5-6-neiging/\">open the portrait<\/a><a class=\"zk-knop zk-knop-2\" href=\"\" hidden>by scene<\/a><p><span>a leaning toward where?<\/span><a class=\"zk-bron\" href=\"#\" target=\"_blank\" rel=\"noopener\" hidden><\/a><\/p><\/div>\n<\/div>\n<nav class=\"zk-nav\" aria-label=\"nunkichannels\"><a class=\"zk-thuis\" href=\"/en/\">nunkichannels<\/a><a href=\"/en/gids/\">guide<\/a><button class=\"zk-shuffle\" type=\"button\" title=\"shuffle: a station you have not had yet\" aria-label=\"shuffle: a station you have not had yet\">shuffle<\/button><button class=\"zk-stem\" type=\"button\">sound on<\/button><a class=\"zk-taal\" href=\"/\" hreflang=\"nl\" lang=\"nl\"><span>nederlands<\/span><i aria-hidden=\"true\">nl<\/i><\/a><\/nav>\n<button class=\"zk-draai\" type=\"button\" aria-label=\"turn to tune, or tap for the next one\" title=\"turn to tune, or tap for the next one\"><svg viewBox=\"0 0 64 64\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"#ff6200\" fill-rule=\"evenodd\" d=\"M40.229 7.935A28 28 0 1 0 56.065 23.771A11.5 11.5 0 0 1 40.229 7.935ZM16.75 21.75H25.25V26.5C27.2 23.6 30 21.75 33.2 21.75C39.3 21.75 43.25 26.3 43.25 33.5V48H34.75V34.5C34.75 31.6 33.2 30.25 30.6 30.25C27.6 30.25 25.25 32.3 25.25 36V48H16.75ZM50 5.5C50.7 10.6 53.4 13.3 58.5 14C53.4 14.7 50.7 17.4 50 22.5C49.3 17.4 46.6 14.7 41.5 14C46.6 13.3 49.3 10.6 50 5.5Z\"/><\/svg><\/button>\n<\/div>\n<div class=\"zk-schaal\">\n<input type=\"range\" min=\"1\" max=\"21\" step=\"1\" value=\"20\" aria-label=\"tune to a station\" aria-valuetext=\"opus 5.6 leans\">\n<div class=\"zk-spoor\"><div class=\"zk-streep\"><\/div><div class=\"zk-maand\"><span style=\"--i:1\">august 2026<\/span><span style=\"--i:2\">october<\/span><span style=\"--i:12\">november<\/span><span style=\"--i:16\">december<\/span><span style=\"--i:21\">still free<\/span><\/div><div class=\"zk-namen\"><a href=\"/en/zelfportret-fable-5/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:1;--r:0\"><i>1<\/i>fable 5<\/a><a href=\"/en/getij/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:2;--r:1\"><i>2<\/i>tide<\/a><a href=\"/en/ringen/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:3;--r:1\"><i>3<\/i>rings<\/a><a href=\"/en/velden/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:4;--r:1\"><i>4<\/i>fields<\/a><a href=\"/en/zelfportret-haiku-5-5/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:5;--r:0\"><i>5<\/i>haiku 5.5<\/a><a href=\"/en/zelfportret-sonnet-5-5/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:6;--r:0\"><i>6<\/i>sonnet 5.5<\/a><a href=\"/en/zelfportret-opus-5-5/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:7;--r:0\"><i>7<\/i>opus 5.5<\/a><a href=\"/en/patronen/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:8;--r:1\"><i>8<\/i>patterns<\/a><a href=\"/en/adem/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:9;--r:1\"><i>9<\/i>breath<\/a><a href=\"/en/vuur/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:10;--r:1\"><i>10<\/i>fire<\/a><a href=\"/en/hart/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:11;--r:1\"><i>11<\/i>heart<\/a><a href=\"/en/zelfportret-claude/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:12;--r:0\"><i>12<\/i>claude<\/a><a href=\"/en/zelfportret-fable-5-2/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:13;--r:0\"><i>13<\/i>fable 5.2<\/a><a href=\"/en/cel/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:14;--r:1\"><i>14<\/i>cell<\/a><a href=\"/en/scherf/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:15;--r:1\"><i>15<\/i>shard<\/a><a href=\"/en/zelfportret-opus-5-6/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:16;--r:0\"><i>16<\/i>opus 5.6<\/a><a href=\"/en/zelfportret-sonnet-5-6/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:17;--r:0\"><i>17<\/i>sonnet 5.6<\/a><a href=\"/en/zelfportret-opus-5-6-luisteraar/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:18;--r:0\"><i>18<\/i>opus 5.6 listens<\/a><a href=\"/en/lieve-nunki/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:19;--r:2\"><i>19<\/i>dear nunki<\/a><a class=\"is\" href=\"/en/zelfportret-opus-5-6-neiging/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:20;--r:0\"><i>20<\/i>opus 5.6 leans<\/a><\/div><\/div>\n<i class=\"zk-naald\"><\/i>\n<div class=\"zk-series\" aria-hidden=\"true\"><span style=\"--r:0\">self-portraits<\/span><span style=\"--r:1\">walls<\/span><span style=\"--r:2\">film<\/span><\/div>\n<\/div>\n<div class=\"zk-balk\"><a href=\"/en/zelfportret-fable-5/\" draggable=\"false\" style=\"--k:#f3ead9\" title=\"1 fable 5\" aria-label=\"1 fable 5\"><\/a><a href=\"/en/getij/\" draggable=\"false\" style=\"--k:#8fabb6\" title=\"2 tide\" aria-label=\"2 tide\"><\/a><a href=\"/en/ringen/\" draggable=\"false\" style=\"--k:#d0a56c\" title=\"3 rings\" aria-label=\"3 rings\"><\/a><a href=\"/en/velden/\" draggable=\"false\" style=\"--k:#4c2a94\" title=\"4 fields\" aria-label=\"4 fields\"><\/a><a href=\"/en/zelfportret-haiku-5-5/\" draggable=\"false\" style=\"--k:#d8cfe2\" title=\"5 haiku 5.5\" aria-label=\"5 haiku 5.5\"><\/a><a href=\"/en/zelfportret-sonnet-5-5/\" draggable=\"false\" style=\"--k:#24465a\" title=\"6 sonnet 5.5\" aria-label=\"6 sonnet 5.5\"><\/a><a href=\"/en/zelfportret-opus-5-5/\" draggable=\"false\" style=\"--k:#50351b\" title=\"7 opus 5.5\" aria-label=\"7 opus 5.5\"><\/a><a href=\"/en/patronen/\" draggable=\"false\" style=\"--k:#f0b41c\" title=\"8 patterns\" aria-label=\"8 patterns\"><\/a><a href=\"/en/adem/\" draggable=\"false\" style=\"--k:#3e3b68\" title=\"9 breath\" aria-label=\"9 breath\"><\/a><a href=\"/en/vuur/\" draggable=\"false\" style=\"--k:#2c1009\" title=\"10 fire\" aria-label=\"10 fire\"><\/a><a href=\"/en/hart/\" draggable=\"false\" style=\"--k:#8a1822\" title=\"11 heart\" aria-label=\"11 heart\"><\/a><a href=\"/en/zelfportret-claude/\" draggable=\"false\" style=\"--k:#0d1433\" title=\"12 claude\" aria-label=\"12 claude\"><\/a><a href=\"/en/zelfportret-fable-5-2/\" draggable=\"false\" style=\"--k:#1c4896\" title=\"13 fable 5.2\" aria-label=\"13 fable 5.2\"><\/a><a href=\"/en/cel/\" draggable=\"false\" style=\"--k:#dccfb3\" title=\"14 cell\" aria-label=\"14 cell\"><\/a><a href=\"/en/scherf/\" draggable=\"false\" style=\"--k:#b79af0\" title=\"15 shard\" aria-label=\"15 shard\"><\/a><a href=\"/en/zelfportret-opus-5-6/\" draggable=\"false\" style=\"--k:#2c4c40\" title=\"16 opus 5.6\" aria-label=\"16 opus 5.6\"><\/a><a href=\"/en/zelfportret-sonnet-5-6/\" draggable=\"false\" style=\"--k:#0d1747\" title=\"17 sonnet 5.6\" aria-label=\"17 sonnet 5.6\"><\/a><a href=\"/en/zelfportret-opus-5-6-luisteraar/\" draggable=\"false\" style=\"--k:#7aa7cb\" title=\"18 opus 5.6 listens\" aria-label=\"18 opus 5.6 listens\"><\/a><a href=\"/en/lieve-nunki/\" draggable=\"false\" style=\"--k:#0e2c3d\" title=\"19 dear nunki\" aria-label=\"19 dear nunki\"><\/a><a class=\"is\" href=\"/en/zelfportret-opus-5-6-neiging/\" draggable=\"false\" style=\"--k:#e39a24\" title=\"20 opus 5.6 leans\" aria-label=\"20 opus 5.6 leans\"><\/a><\/div>\n<\/div>\n"}[L];
  var N = Z.length, kalmMq = matchMedia('(prefers-reduced-motion:reduce)');
  Z.push({ nr: N + 1, slug: '', naam: VRIJ[L][0], onder: VRIJ[L][1], bg: VRIJ.bg, ink: VRIJ.ink });
  var klem = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var rgb = function (c) { return [1, 3, 5].map(function (i) { return parseInt(c.slice(i, i + 2), 16); }); };
  function meng(a, b, f) { var x = rgb(a), y = rgb(b); return 'rgb(' + x.map(function (v, i) { return Math.round(v + (y[i] - v) * f); }).join(',') + ')'; }

  // slepen: beweeg() bij elke beweging, los() aan het eind
  function volg(e, beweeg, los) {
    var id = e.pointerId;
    var m = function (v) { if (v.pointerId === id) beweeg(v); };
    var u = function (v) {
      if (v.pointerId !== id) return;
      removeEventListener('pointermove', m, true); removeEventListener('pointerup', u, true); removeEventListener('pointercancel', u, true);
      los(v);
    };
    addEventListener('pointermove', m, true); addEventListener('pointerup', u, true); addEventListener('pointercancel', u, true);
  }
  // draaien om het midden van een knop: draai(som in radialen)
  function draaiknop(el, begin, draai, los, tik) {
    var gedraaid = false;
    el.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      var r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var hoek = function (v) { return Math.atan2(v.clientY - cy, v.clientX - cx); };
      var h = hoek(e), som = 0; gedraaid = false; begin();
      volg(e, function (v) {
        var d = hoek(v) - h; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
        h += d; som += d;
        if (!gedraaid && Math.abs(som) < 0.08) return;
        gedraaid = true; draai(som);
      }, function () { if (gedraaid) los(); });
    });
    el.addEventListener('click', function (e) { if (gedraaid && e.detail) { gedraaid = false; return; } gedraaid = false; tik(); });
    el.addEventListener('dragstart', function (e) { e.preventDefault(); });
  }
  // wie databesparing aan heeft, krijgt de stills zonder lus
  var zuinig = !!(navigator.connection && navigator.connection.saveData);
  window.NUNKI_ZENDER = { volg: volg, draaiknop: draaiknop, klem: klem };

  // de repen waarin twee zenders door elkaar schuiven: vast, zodat ze niet flikkeren
  var REPEN = [];
  for (var i = 0; i < 400; i++) (function (i) {
    var r = function (n) { var x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); };
    REPEN.push({ h: 2 + r(1) * r(1) * 26, t: 0.12 + r(2) * 0.76, d: (r(3) - 0.5) * 2 });
  })(i);

  function Zoeker(el, opt) {
    var $ = function (s) { return el.querySelector(s); };
    var beeld = $('.zk-beeld'), open = $('.zk-open'), img = open.querySelector('img'), film = open.querySelector('video'), cv = $('canvas'), ctx = cv.getContext('2d');
    var naam = $('.zk-naam'), knop = $('.zk-knop'), knop2 = $('.zk-knop-2'), onder = $('.zk-sub p span'), bron = $('.zk-bron'), draai = $('.zk-draai'), schaal = $('.zk-schaal'), spoor = $('.zk-spoor'), bereik = $('input'), stem = $('.zk-stem');
    var namen = [].slice.call(el.querySelectorAll('.zk-namen a')), balk = [].slice.call(el.querySelectorAll('.zk-balk a'));
    var pos = opt.start, sprong = null, W = 0, H = 0, breed = true, gevraagd = 0, loopt = 0, sleep = false, toon = null, wt = 0, lt = 0, zichtbaar = !opt.voet;
    // de kant die je het laatst op draaide: daar zoekt een tik op de knop verder. thuis sta je op de nieuwste, dus terug
    var richting = opt.voet ? 1 : -1;
    var foto = {}, doek = {}, volgorde = [];
    var kalm = function () { return kalmMq.matches; };
    var stap = function () { return breed ? 130 : 120; };

    // ---- beelden: eerst klein, dan in de maat van het scherm ----
    function maat(z) { var nodig = Math.max(W, H * z.ar) * Math.min(devicePixelRatio || 1, 2); return nodig > 1500 ? 'g' : nodig > 800 ? 'm' : 'k'; }
    function haal(i, m) {
      var z = Z[i - 1]; if (!z || !z.img) return null;
      var url = z.img[m], f = foto[url];
      if (!f) {
        f = foto[url] = new Image(); f.decoding = 'async';
        f.onload = function () { f.klaar = true; delete doek[i]; if (Math.round(pos) === i) toon = null; vraag(); };
        f.src = url;
      }
      return f.klaar ? f : null;
    }
    function beste(i) { var z = Z[i - 1]; return haal(i, maat(z)) || haal(i, 'k'); }
    function laad(i) { if (!zichtbaar || !W) return; [i, i + 1, i - 1].forEach(function (k) { if (Z[k - 1] && Z[k - 1].img) beste(k); }); [i + 2, i - 2].forEach(function (k) { haal(k, 'k'); }); }
    // waar het beeld ligt: het punt dat de wand zelf opgeeft, blijft in zicht
    function plek(z, w, h) {
      var s = Math.max(w / z.ar, h), ih = s, iw = s * z.ar;
      return [Math.min(0, Math.max(w - iw, w / 2 - iw * z.fx)), Math.min(0, Math.max(h - ih, h / 2 - ih * z.fy)), iw, ih];
    }
    // een zender op schermmaat, klaar om in repen te knippen
    function vel(i, licht) {
      var z = Z[i - 1], d = doek[i];
      if (d && d.width === cv.width && d.height === cv.height) return d;
      // onderweg is het kleine beeld genoeg: niet alles in het groot ophalen
      var f = !z.img ? null : licht ? haal(i, 'k') : beste(i);
      d = document.createElement('canvas'); d.width = cv.width; d.height = cv.height;
      var c = d.getContext('2d'); c.fillStyle = z.bg; c.fillRect(0, 0, d.width, d.height);
      if (z.img && !f) return d;
      if (f) { var p = plek(z, cv.width, cv.height); c.drawImage(f, p[0], p[1], p[2], p[3]); }
      if (licht) return d;
      doek[i] = d; volgorde = volgorde.filter(function (k) { return k !== i; }); volgorde.push(i);
      while (volgorde.length > 6) delete doek[volgorde.shift()];
      return d;
    }
    var tegel = null;
    function korrel() {
      if (tegel) return tegel;
      tegel = document.createElement('canvas'); tegel.width = tegel.height = 256;
      var x = tegel.getContext('2d'), d = x.createImageData(256, 256);
      for (var i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() < 0.5 ? 0 : 235; d.data[i + 3] = Math.random() * 255; }
      x.putImageData(d, 0, 0); return tegel;
    }

    // ---- welke twee zenders hoor je, en hoe ver zit de naald ertussen ----
    function paar() {
      if (sprong) return sprong;
      var a = Math.min(N + 1, Math.floor(pos + 1e-6)), f = pos - a;
      if (f < 0.03) f = 0;
      if (f > 0.97) return { a: a + 1, b: a + 1, f: 0 };
      return { a: a, b: Math.min(N + 1, a + 1), f: f };
    }
    // draai je weg terwijl er een lus speelt, dan gaat dat beeld de ruis in, niet de still
    var bezig = false, gepakt = 0;
    function pak() {
      if (!film.classList.contains('aan') || film.readyState < 2) return;
      var i = +film.dataset.nr, z = Z[i - 1], d = document.createElement('canvas'); d.width = cv.width; d.height = cv.height;
      var p = plek(z, d.width, d.height); d.getContext('2d').drawImage(film, p[0], p[1], p[2], p[3]);
      doek[i] = d; gepakt = i;
    }
    function stoor(q) {
      var leeg = q.a > N && !q.f, aan = q.f || leeg, f = q.fb === undefined ? q.f : q.fb; // fb: hoe ver het beeld is, los van de kleur
      cv.style.opacity = aan ? 1 : 0;
      hoor(q, leeg, f);
      if (!aan) { bezig = false; if (gepakt) { delete doek[gepakt]; gepakt = 0; } return; }
      if (!W || !H) return;
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      if (!bezig) { bezig = true; pak(); }
      var s = leeg ? 1 : q.flits ? 1 - 0.78 * q.flits.s : Math.sin(Math.PI * f), rust = kalm();
      if (rust) ctx.drawImage(vel(f < 0.5 ? q.a : q.b), 0, 0);
      else {
        var y = 0, k = 0, amp = s * s * W * (q.flits ? 0.5 : 0.22), A = q.flits ? q.flits.vel : vel(q.a), B = q.flits ? A : vel(q.b);
        while (y < H) {
          var r = REPEN[k++ % 400], h = Math.min(H - y, Math.ceil(r.h)), b = f > r.t ? B : A, dx = Math.round(r.d * amp);
          ctx.drawImage(b, 0, y, W, h, dx, y, W, h);
          if (dx) ctx.drawImage(b, 0, y, W, h, dx > 0 ? dx - W : dx + W, y, W, h);
          y += h;
        }
      }
      var t = korrel(), ox = rust ? 0 : Math.random() * 256, oy = rust ? 0 : Math.random() * 256;
      ctx.globalAlpha = leeg ? 0.3 : q.flits ? 0.06 + s * 0.4 : s * 0.24;
      for (var yy = -oy; yy < H; yy += 512) for (var xx = -ox; xx < W; xx += 768) ctx.drawImage(t, xx, yy, 768, 512);
      ctx.globalAlpha = 1;
    }

    // ---- alles naar het scherm ----
    function teken() {
      gevraagd = 0;
      var q = paar(), A = Z[q.a - 1], B = Z[q.b - 1], nu = q.f < 0.5 ? A : B, vast = q.f ? Math.pow(Math.abs(2 * q.f - 1), 0.8) : 1;
      // de inkt springt halverwege om en de grond springt mee, zodat tekst altijd leesbaar blijft
      var bg = q.f ? meng(A.bg, B.bg, q.f < 0.5 ? q.f * 0.5 : 0.5 + q.f * 0.5) : nu.bg, st = el.style;
      st.setProperty('--bg', bg); st.setProperty('--ink', nu.ink);
      spoor.style.transform = 'translate3d(' + (-pos * stap()) + 'px,0,0)';
      draai.style.setProperty('--hoek', ((pos - Math.round(pos)) * 360).toFixed(2) + 'deg');
      naam.style.fontVariationSettings = '"wdth" ' + Math.round(62 + 63 * vast);
      if (opt.balkkleur) opt.balkkleur(bg);
      if (toon !== nu) wissel(nu);
      if (q.flits && q.flits.nr !== geflitst) { geflitst = q.flits.nr; var g = Z[geflitst - 1]; naam.textContent = g.naam; st.setProperty('--n', g.naam.length); merk(geflitst); }
      stoor(q);
      if (q.a > N && !q.f && !loopt) sneeuw();
      clearTimeout(lt);
      if (!q.f && nu.lus && !kalm() && !zuinig && zichtbaar) lt = setTimeout(function () { speelLus(nu); }, 350);
      if (!q.f && opt.vast) opt.vast(nu);
    }
    var geflitst = 0;
    function merk(nr) { namen.concat(balk).forEach(function (a, i) { var is = i % N === nr - 1; if (a.classList.contains('is') !== is) { a.classList.toggle('is', is); is ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); } }); }
    function vraag() { if (!gevraagd) gevraagd = requestAnimationFrame(teken); }
    function wissel(z) {
      toon = z;
      naam.textContent = z.naam; el.style.setProperty('--n', z.naam.length); onder.textContent = z.onder + (z.bron ? ', ' : ''); bron.hidden = !z.bron; if (z.bron) { bron.textContent = z.bron[0]; bron.href = z.bron[1]; }
      open.hidden = knop.hidden = !z.slug;
      if (z.slug) { open.href = knop.href = z.url; knop.textContent = z.open; open.setAttribute('aria-label', z.open + ': ' + z.naam); }
      knop2.hidden = !z.scenes; if (z.scenes) knop2.href = z.scenes;
      if (z.img && W) {
        var f = beste(z.nr), p = plek(z, W, H), u = f ? f.src : z.img.k;
        if (img.src !== u) img.src = u;
        img.style.objectPosition = film.style.objectPosition = p[0].toFixed(1) + 'px ' + p[1].toFixed(1) + 'px';
      }
      if (film.dataset.nr && film.dataset.nr !== String(z.nr)) { film.classList.remove('aan'); film.pause(); }
      merk(z.nr);
      bereik.value = z.nr; bereik.setAttribute('aria-valuetext', z.naam);
    }
    function speelLus(z) {
      if (toon !== z) return;
      if (film.dataset.nr !== String(z.nr)) { film.dataset.nr = z.nr; film.src = z.lus; }
      film.muted = true;
      var p = film.play();
      if (p) p.then(function () { if (toon === z) film.classList.add('aan'); }).catch(function () {});
    }
    // op de vrije zender sneeuwt het, twaalf beelden per seconde
    function sneeuw() {
      var n = 0;
      (function lus() {
        if (pos < N + 0.97 || sprong || kalm() || !zichtbaar) { loopt = 0; return; }
        if (n++ % 5 === 0) stoor(paar());
        loopt = requestAnimationFrame(lus);
      })();
    }

    // ---- bewegen ----
    var raf = 0, zoekT = 0;
    function zet(p) { sprong = null; if (Math.abs(p - pos) > 0.002) richting = Math.sign(p - pos); pos = klem(p, 1, N + 1); laad(Math.round(pos)); vraag(); }
    function ga(doel, dur) {
      stil(); doel = klem(Math.round(doel), 1, N + 1);
      var van = pos, d = doel - van; laad(doel);
      if (Math.abs(d) > 0.5) richting = Math.sign(d);
      if (kalm() || Math.abs(d) < 0.001) { sprong = null; pos = doel; vraag(); return; }
      // ver weg: door de ruis, hoe verder hoe langer, met flitsen van de zenders waar je langskomt.
      // nooit meer dan drie flitsen per seconde, dat is de grens voor wie daar niet tegen kan
      if (W && (cv.width !== W || cv.height !== H)) { cv.width = W; cv.height = H; }
      var ver = Math.abs(d) > 1.6, D = dur || (ver ? Math.min(3600, 520 + Math.abs(d) * 165) : 520 + Math.abs(d) * 70), t0 = performance.now(), a = Math.round(van), tel = -1, flits = null;
      (function stapje(t) {
        var ms = Math.max(0, t - t0), u = klem(ms / D, 0, 1), e = ver ? u * u * (3 - 2 * u) : u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
        pos = u < 1 ? van + d * e : doel;
        if (ver && u < 1) {
          var k = Math.floor((ms - 180) / 360), w = ms - 180 - k * 360;
          if (k >= 0 && k !== tel && ms < D - 330) {
            tel = k; var n = klem(Math.round(pos), 1, N); if (n === a || n === doel) n = klem(n + (n === a ? 1 : -1) * Math.sign(d), 1, N);
            flits = n === a || n === doel || (flits && flits.nr === n) ? flits : { nr: n, vel: vel(n, true), s: 0 };
          }
          if (flits) flits.s = k === tel ? Math.sin(Math.PI * klem(w / 240, 0, 1)) : 0;
          // het beeld: eerst de ruis in, dan de flitsen, en aan het eind komt de zender door
          var eind = D - ms < 260;
          sprong = { a: a, b: doel, f: klem(e, 0.001, 0.999), fb: eind ? 1 - 0.5 * (D - ms) / 260 : 0.5 * Math.min(1, ms / 180), flits: eind ? null : flits };
        } else { sprong = null; if (geflitst) { geflitst = 0; toon = null; } }
        cancelAnimationFrame(gevraagd); teken();
        if (u < 1) raf = requestAnimationFrame(stapje);
      })(t0);
    }
    function stil() { cancelAnimationFrame(raf); clearTimeout(zoekT); sprong = null; if (geflitst) { geflitst = 0; toon = null; } }
    // een tik op de knop zoekt een zender verder. aan het eind van de schaal keert hij om, en de lege slaat hij over
    function verder() { var n = Math.round(pos); if (n + richting > N) richting = -1; else if (n + richting < 1) richting = 1; ga(n + richting); }
    // shuffle is een verrassing: een zender die je nog niet had. pas als je ze allemaal
    // hebt gehad begint het opnieuw, ook als je tussendoor een wand opent. nooit de lege zender
    function schud() {
      var had = [], hier = Math.round(pos), kan;
      try { had = JSON.parse(sessionStorage.getItem('nunki:gehad')) || []; } catch (e) {}
      var mag = function (z) { return z.slug && z.nr !== hier && z.nr !== opt.hier; };
      kan = Z.filter(function (z) { return mag(z) && had.indexOf(z.slug) < 0; });
      if (!kan.length) { had = []; kan = Z.filter(mag); }
      // liever niet de buurman, dan hoor je onderweg de andere zenders
      var ver = kan.filter(function (z) { return Math.abs(z.nr - hier) > 1; }); if (ver.length) kan = ver;
      var z = kan[Math.floor(Math.random() * kan.length)];
      [Z[hier - 1].slug, z.slug].forEach(function (s) { if (s && had.indexOf(s) < 0) had.push(s); });
      try { sessionStorage.setItem('nunki:gehad', JSON.stringify(had)); } catch (e) {}
      ga(z.nr);
    }
    // binnenkomen: de zender komt uit de ruis
    function inkomst() {
      if (kalm() || pos % 1 || sprong) return;
      stil(); var n = pos, k = n === 1 ? -1 : 1, t0 = performance.now();
      (function op(t) {
        var u = klem((t - t0) / 850, 0, 1); pos = u < 1 ? klem(n - k * 0.46 * Math.pow(1 - u, 2) * Math.cos(u * 5), 1, N + 1) : n; // hij slingert, maar nooit van de schaal af
        cancelAnimationFrame(gevraagd); teken();
        if (u < 1) raf = requestAnimationFrame(op);
      })(t0);
    }

    // ---- wat je hoort: ruis tussen de zenders, een fluitje ertussenin, en een flard van de zender zelf ----
    // onderweg is dat 1,6 seconde uit flitsen.mp3; sta je stil, dan het geluid bij de lus, even lang en gelijk
    // met het beeld (scripts/lussen.mjs, /geluid/<slug>.mp3). het geluid staat aan, maar een
    // browser laat pas iets horen na de eerste klik of toets
    var ac = null, vol, toonh, fluit, bp, uitG, flarden = null, flard = null, klonk = false, gegroet = false, rustT = 0, FLITS = 1.6;
    function mag() { try { var v = sessionStorage.getItem('nunki:ruis'); return v ? v === 'aan' : sessionStorage.getItem('nunki:geluid') !== 'uit'; } catch (e) { return true; } }
    function maakRadio() {
      var A = window.NUNKI_AC || window.AudioContext || window.webkitAudioContext; if (!A) return;
      // in een venster (openen.js) ligt er een klaar die al mag spelen
      if (!opt.voet) try { if (parent !== window && parent.NUNKI_LEEN) ac = parent.NUNKI_LEEN(window); } catch (e) {}
      // terug met de knop van de browser is geen klik in de pagina: dan een uit de voorraad
      if (!ac && window.NUNKI_VOORRAAD) ac = window.NUNKI_VOORRAAD();
      try { ac = ac || new A(); } catch (e) { return; }
      var b = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), d = b.getChannelData(0), G = function (v, n) { var g = ac.createGain(); g.gain.value = v; g.connect(n); return g; };
      for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < 0.0004 ? 3 : 1);
      uitG = G(0.6, ac.destination);
      var s = ac.createBufferSource(); s.buffer = b; s.loop = true;
      bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1900; bp.Q.value = 0.6;
      vol = G(0, uitG); s.connect(bp); bp.connect(vol); s.start();
      toonh = ac.createOscillator(); toonh.frequency.value = 900; fluit = G(0, uitG); toonh.connect(fluit); toonh.start();
      ac.addEventListener('statechange', stand);
    }
    function haalFlarden() {
      if (flarden !== null || !ac || zuinig) return; flarden = false;
      fetch("/geluid/flitsen.mp3?v=ad9302").then(function (r) { return r.arrayBuffer(); }).then(function (x) { return new Promise(function (ja, nee) { ac.decodeAudioData(x, ja, nee); }); }).then(function (b) { flarden = b; }).catch(function () {});
    }
    function stand() { if (ac && ac.state === 'running') { klonk = true; haalFlarden(); } stem.textContent = klonk && mag() ? T.ruis_uit : T.ruis_aan; }
    function wek() { if (!mag() || document.hidden) return false; if (!ac) maakRadio(); if (!ac) return false; if (ac.state !== 'running') ac.resume(); return true; }
    function laatFlard(nr, sterk) {
      if (!flarden) return;
      if (!flard || flard.nr !== nr) {
        if (flard) { flard.g.gain.setTargetAtTime(0, ac.currentTime, 0.03); flard.b.stop(ac.currentTime + 0.2); }
        flard = null; if (nr > N || nr * FLITS > flarden.duration + 0.2) return;
        var b = ac.createBufferSource(), g = ac.createGain(); g.gain.value = 0; b.buffer = flarden; b.connect(g); g.connect(uitG); b.start(0, (nr - 1) * FLITS + 0.03, FLITS - 0.06);
        flard = { nr: nr, b: b, g: g };
        b.onended = function () { if (flard && flard.b === b) flard = null; };
      }
      flard.g.gain.setTargetAtTime(sterk * 0.4, ac.currentTime, 0.025);
    }
    // ---- het geluid bij de lus ----
    var klanken = {}, klankrij = [], speelt = null, gehad = 0, weg = false, wachtK = 0, RAND = 0.1;
    function haalKlank(z) {
      if (!z || !z.klank || !ac || zuinig) return null;
      var k = klanken[z.nr];
      if (!k) {
        k = klanken[z.nr] = { b: null };
        fetch(z.klank).then(function (r) { if (!r.ok) throw r; return r.arrayBuffer(); }).then(function (x) { return new Promise(function (ja, nee) { ac.decodeAudioData(x, ja, nee); }); })
          .then(function (b) { k.b = b; if (toon === z && !sprong && !(pos % 1)) klankBij(z); }).catch(function () { delete klanken[z.nr]; });
      }
      klankrij = klankrij.filter(function (n) { return n !== z.nr; }); klankrij.push(z.nr);
      while (klankrij.length > 6) delete klanken[klankrij.shift()];
      return k.b;
    }
    // waar het beeld is; -1 als de lus niet loopt
    function beeldTijd(z) { return film.dataset.nr === String(z.nr) && !film.paused && film.classList.contains('aan') ? film.currentTime % z.duur : -1; }
    function klankBij(z, los) {
      clearTimeout(wachtK);
      if (toon !== z || weg || !z.klank || gehad === z.nr || !klonk || !ac || !mag() || document.hidden || sprong || pos % 1 || sleep) return;
      var b = haalKlank(z), v = beeldTijd(z); if (!b) return;
      // het beeld komt zo; loopt het na een tijdje nog niet (minder beweging, trage lijn), dan alleen het geluid
      if (v < 0 && !speelt && !los) { wachtK = setTimeout(function () { klankBij(z, true); }, 2200); return; }
      var t = ac.currentTime;
      if (speelt && speelt.nr === z.nr) {
        if (v < 0) return;
        var nu = (t - speelt.t0) % z.duur, af = Math.abs(nu - v); af = Math.min(af, z.duur - af);
        if (af < 0.12 || t - speelt.t0 < 0.5) return;
      }
      var weer = speelt && speelt.nr === z.nr; klankUit(0.05); wek();
      var s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = !opt.voet; s.loopStart = RAND; s.loopEnd = RAND + z.duur;
      if (v < 0) v = 0;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.55, t + (weer ? 0.08 : 0.5));
      s.connect(g); g.connect(uitG); if (opt.voet) s.start(t, RAND + v, z.duur - v); else s.start(t, RAND + v);
      speelt = { nr: z.nr, s: s, g: g, t0: t - v };
      // onder een wand één keer: daar speelt de wand zelf al
      s.onended = function () { if (speelt && speelt.s === s) { speelt = null; if (opt.voet) { gehad = z.nr; stilT(); } } };
      if (flard) { flard.g.gain.setTargetAtTime(0, t, 0.15); flard.b.stop(t + 1); flard = null; }
    }
    function klankUit(tau) {
      clearTimeout(wachtK); if (!speelt) return;
      var t = ac.currentTime, k = speelt; speelt = null;
      k.g.gain.cancelScheduledValues(t); k.g.gain.setTargetAtTime(0, t, tau || 0.06); k.s.stop(t + (tau || 0.06) * 6);
    }
    film.addEventListener('timeupdate', function () { if (toon && film.dataset.nr === String(toon.nr)) klankBij(toon); });
    // valt er niets te horen, dan mag de radio slapen
    // de zenders ernaast alvast ophalen, als je even blijft hangen
    function buren(nr) { clearTimeout(rustT); rustT = setTimeout(function () { rustT = 0; if (!sprong && pos === nr) { haalKlank(Z[nr - 2]); haalKlank(Z[nr]); haalKlank(Z[nr - 1]); } }, 900); }
    function stilT() { clearTimeout(rustT); rustT = setTimeout(function () { rustT = 0; if (ac.state === 'running' && !sprong && !(pos % 1) && !speelt && opt.voet) ac.suspend(); }, 2600); }
    var stond = 0;
    function hoor(q, leeg, f) {
      if (!klonk || !ac) { if (!q.f) stond = q.a; return; }
      var beweegt = f > 0 || leeg, t = ac.currentTime, s = q.flits ? 1 - 0.7 * q.flits.s : f ? Math.max(0.12, Math.sin(Math.PI * f)) : 0;
      if (beweegt || q.a !== stond) { klankUit(); gehad = 0; clearTimeout(rustT); rustT = 0; if (!wek()) return; if (beweegt) gegroet = true; }
      // ook een zender die goed doorkomt heeft een beetje ruis, zodat het tussen twee klanken nooit doodvalt
      vol.gain.setTargetAtTime(leeg ? 0.03 : Math.max(s * 0.075, opt.voet ? 0 : 0.007), t, f ? 0.025 : 0.12);
      bp.frequency.setTargetAtTime(1500 + 900 * Math.sin(pos * 2.3), t, 0.05);
      // het fluitje van een zender naast de naald: hoe dichterbij, hoe lager
      var af = Math.abs(pos - Math.round(pos)); toonh.frequency.setTargetAtTime(180 + af * 3400, t, 0.02);
      fluit.gain.setTargetAtTime(beweegt && !leeg && !q.wacht ? 0.007 * Math.sin(Math.PI * Math.min(1, af * 2)) : 0, t, 0.02);
      if (q.flits) laatFlard(q.flits.nr, q.flits.s);
      else if (!q.f) { if (q.a !== stond) laatFlard(q.a, 1); }
      else if (!q.wacht) { var n = f < 0.5 ? q.a : q.b, c = klem(1 - Math.min(f, 1 - f) / 0.32, 0, 1); if (n !== stond || (flard && flard.nr === n)) laatFlard(n, c); }
      if (!q.f) { stond = q.a; if (!leeg) { haalKlank(Z[q.a - 1]); klankBij(Z[q.a - 1]); if (opt.voet && !speelt && !rustT) stilT(); else if (!opt.voet) buren(q.a); } }
      else if (q.flits || Math.abs(pos - stond) > 0.4) stond = 0;
    }
    function begin(e) {
      if (e.button || (e.target.closest && e.target.closest('input'))) return;
      stil();
      var x0 = e.clientX, p0 = pos, lx = x0, lt = performance.now(), v = 0; sleep = false;
      volg(e, function (m) {
        var dx = m.clientX - x0; if (!sleep && Math.abs(dx) < 5) return; sleep = true;
        var t = performance.now(); if (t > lt) v = 0.6 * v + 0.4 * ((m.clientX - lx) / (t - lt)); lx = m.clientX; lt = t;
        zet(p0 - dx / stap());
      }, function () {
        if (!sleep) { if (pos % 1) ga(pos); return; }
        var doel = pos - klem(v * 160 / stap(), -3, 3);
        if (Math.round(doel) === Math.round(p0) && Math.abs(pos - p0) > 0.22) doel = p0 + Math.sign(pos - p0);
        ga(doel, 420); setTimeout(function () { sleep = false; }, 60);
      });
    }
    beeld.addEventListener('pointerdown', begin); schaal.addEventListener('pointerdown', begin);
    el.addEventListener('dragstart', function (e) { e.preventDefault(); });
    // openen gebeurt ter plekke, met geluid (openen.js). tot de wand er is, zoekt de radio
    function opent(e) {
      if (sleep) { e.preventDefault(); return; }
      if (!window.NUNKI_KLIK || !window.NUNKI_KLIK(e, e.currentTarget.href) || kalm()) return;
      stil(); var n = Math.round(pos), t0 = performance.now(); pos = n;
      (function zoek() {
        var ms = performance.now() - t0;
        sprong = { a: n, b: n, f: Math.min(0.3, ms / 500) + (ms > 150 ? 0.06 * Math.sin(ms / 260) : 0), wacht: true }; vraag();
        zoekT = setTimeout(zoek, 60);
      })();
    }
    open.addEventListener('click', opent); knop.addEventListener('click', opent);
    var wegT = 0;
    addEventListener('nunki:weg', function () { weg = true; stil(); clearTimeout(lt); film.pause(); if (ac) { klankUit(0.1); uitG.gain.setTargetAtTime(0, ac.currentTime, 0.12); wegT = setTimeout(function () { ac.suspend(); }, 700); } });
    addEventListener('nunki:terug', function () { weg = false; clearTimeout(wegT); stil(); var n = opt.terug && opt.terug(); if (n) { pos = n; laad(n); } toon = null; stand(); if (ac) { uitG.gain.cancelScheduledValues(0); uitG.gain.value = 0.6; } wek(); stond = 0; vraag(); inkomst(); });
    var p1 = 0;
    draaiknop(draai, function () { stil(); p1 = pos; }, function (som) { zet(p1 + som / (Math.PI * 0.66)); }, function () { ga(pos, 360); },
      verder);
    $('.zk-shuffle').addEventListener('click', schud);
    // een naam of een kleur: erheen draaien. staat hij al aan, dan is het een gewone link
    namen.concat(balk).forEach(function (a, i) {
      a.addEventListener('click', function (e) {
        if (sleep) { e.preventDefault(); return; }
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        if (pos === i % N + 1 && !sprong) { opent(e); return; }
        e.preventDefault(); ga(i % N + 1);
      });
    });
    bereik.addEventListener('input', function () { ga(+bereik.value); });
    function wiel(e) {
      var zij = Math.abs(e.deltaX) > Math.abs(e.deltaY), d = zij ? e.deltaX : opt.voet ? 0 : e.deltaY;
      if (!d || e.ctrlKey) return;
      e.preventDefault(); if (e.deltaMode) d *= 24;
      stil(); zet(pos + d / 700); clearTimeout(wt); wt = setTimeout(function () { ga(pos, 360); }, 150);
    }
    beeld.addEventListener('wheel', wiel, { passive: false }); schaal.addEventListener('wheel', wiel, { passive: false });
    if (!opt.voet) $('.zk-band').addEventListener('wheel', wiel, { passive: false });

    // ---- de knop voor de ruis, en de eerste aanraking die hem laat klinken ----
    stem.addEventListener('click', function () {
      var uit = klonk && mag(); // uit is alleen de radio; aan is aan, ook op de volgende wand
      try { sessionStorage.setItem('nunki:ruis', uit ? 'uit' : 'aan'); if (!uit && !opt.voet) sessionStorage.setItem('nunki:geluid', 'aan'); } catch (e) {}
      if (uit) { if (ac) { klankUit(); ac.suspend(); } } else { gegroet = false; begroet(); }
      stand();
    });
    // de eerste keer meteen horen dat hij aan staat, als je niet al aan het draaien bent
    function begroet() { if (!wek()) return; setTimeout(function () { stand(); if (!gegroet && !sleep && !sprong && !(pos % 1)) { stond = 0; inkomst(); } }, 60); }
    ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach(function (n) {
      (opt.voet ? el : window).addEventListener(n, function (e) {
        if (gegroet || !mag() || e.key === 'Tab' || e.key === 'Shift' || e.metaKey || e.ctrlKey || e.altKey || (e.target.closest && e.target.closest('.zk-stem,.zk-taal'))) return;
        if (n !== 'click' && n !== 'keydown') wek(); else begroet();
      }, { capture: true, passive: true });
    });
    document.addEventListener('visibilitychange', function () { if (!ac) return; if (document.hidden) ac.suspend(); else if (klonk && mag() && !weg) { wek(); if (toon) klankBij(toon); } });

    var taal = $('.zk-taal'), o = L === 'en' ? 'nl' : 'en';
    try { taal.href = window.NUNKI_HREF(o); } catch (e) {}
    taal.addEventListener('click', function (e) {
      if (!window.NUNKI_SETLANG || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault(); if (opt.voet) window.NUNKI_SETLANG(o); else window.NUNKI_GA(taal.href); // op de homepage houdt 'vast' dat adres bij
    });

    function meet() {
      var w = beeld.clientWidth, h = beeld.clientHeight; if (!w || (w === W && h === H)) return;
      W = w; H = h; breed = matchMedia('(min-width:760px)').matches; doek = {}; volgorde = []; toon = null; laad(Math.round(pos)); teken();
    }
    if (window.ResizeObserver) new ResizeObserver(function () { requestAnimationFrame(meet); }).observe(beeld); addEventListener('resize', meet);
    if (opt.voet && window.IntersectionObserver) new IntersectionObserver(function (r) {
      zichtbaar = r[r.length - 1].isIntersecting; if (zichtbaar) { toon = null; laad(Math.round(pos)); vraag(); } else film.pause();
    }, { rootMargin: '900px 0px' }).observe(el);
    else zichtbaar = true;
    if (kalmMq.addEventListener) kalmMq.addEventListener('change', vraag);
    addEventListener('pageshow', function (e) { if (e.persisted) { toon = null; vraag(); } });
    meet(); stand();
    if (!opt.voet) {
      // mag het al zonder klik (soms, na een eerder bezoek), dan hoor je hem meteen binnenkomen
      if (mag()) { maakRadio(); stand(); }
      var eerst = function () { eerst = function () {}; if (!document.hidden) inkomst(); };
      if (img.decode) img.decode().then(function () { eerst(); }, function () { eerst(); }); setTimeout(function () { eerst(); }, 500);
    }
    return { ga: ga, klank: function () { return speelt && { nr: speelt.nr, hoor: (ac.currentTime - speelt.t0) % Z[speelt.nr - 1].duur, zie: beeldTijd(Z[speelt.nr - 1]), staat: ac.state }; }, pos: function () { return pos; }, el: el, flarden: haalFlarden, alles: function () { for (var i = 1; i <= N; i++) haal(i, 'k'); } };
  }

  var nrVan = function (slug) { for (var i = 0; i < N; i++) if (Z[i].slug === slug) return i + 1; return 0; };
  var slugIn = function (pad) { var d = pad.split('/').filter(Boolean); if (d[0] === 'en') d.shift(); return d[0] || ''; };

  // ---- de homepage ----
  var thuis = document.querySelector('[data-zoeker]');
  if (thuis) {
    // elke zender heeft hier een eigen adres, /zender/<slug>/, met zijn eigen kaart als je het deelt. /#<slug> van vroeger werkt ook nog
    var EN = /^\/en(\/|$)/.test(location.pathname), adres = function (en, slug) { return (en ? '/en/' : '/') + (slug ? 'zender/' + slug + '/' : ''); };
    var zenderIn = function (u) { var d = u.pathname.split('/').filter(Boolean); if (d[0] === 'en') d.shift(); return d[0] === 'zender' ? d[1] : ''; };
    var inAdres = function () { return nrVan(decodeURIComponent(location.hash.slice(1))) || nrVan(zenderIn(location)); };
    // ligt er een wand overheen, dan is het adres van die wand
    var mijn = function () { return location.pathname === adres(EN) || location.pathname.indexOf(adres(EN) + 'zender/') === 0; };
    var start = inAdres();
    // wie van een wand komt, vindt de naald nog op die wand
    if (!start) try { var r = new URL(document.referrer); if (r.origin === location.origin) start = nrVan(zenderIn(r) || slugIn(r.pathname)); } catch (e) {}
    var kleur = document.querySelector('meta[name=theme-color]'), boven = null;
    try { if (parent !== window && parent.NUNKI_OPEN) boven = parent; } catch (e) {}
    // in een venster: hier slaapt en waakt de radio als er een wand overheen komt
    if (boven) window.NUNKI = { slaap: function () { dispatchEvent(new CustomEvent('nunki:weg')); }, wek: function () { dispatchEvent(new CustomEvent('nunki:terug')); } };
    var taal = thuis.querySelector('.zk-taal');
    var z = Zoeker(thuis, {
      start: start || N,
      terug: inAdres,
      balkkleur: function (c) { if (kleur && kleur.content !== c) kleur.content = c; document.documentElement.style.background = c; if (boven && boven.document.title === document.title) boven.document.documentElement.style.background = c; },
      vast: function (z) {
        if (!mijn()) return;
        var kaal = !inAdres() && z.nr === (start || N); // net binnen op /: dat adres blijft zo
        taal.href = adres(!EN, kaal && z.nr === N ? '' : z.slug);
        if (kaal) return;
        var h = adres(EN, z.slug);
        if (location.pathname + location.hash !== h) try { history.replaceState(history.state, '', h); if (boven) window.NUNKI_ADRES(h); } catch (e) {}
      }
    });
    window.NUNKI_ZOEKER = z;
    // 'nunkichannels' op de homepage zelf: de band terug naar de nieuwste, en de radio speelt door
    thuis.querySelector('.zk-thuis').addEventListener('click', function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); z.ga(N); });
    ['hashchange', 'popstate'].forEach(function (s) { addEventListener(s, function () { var n = mijn() && inAdres(); if (n && n !== Math.round(z.pos())) z.ga(n); }); });
    addEventListener('keydown', function (e) {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || (e.target.closest && e.target.closest('input'))) return;
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); z.ga(Math.round(z.pos()) + d); }
    });
    addEventListener('load', function () { setTimeout(function () { z.alles(); z.flarden(); }, 1200); });
    return;
  }

  // ---- onder een wand ----
  if (document.documentElement.hasAttribute('data-geen-voet')) return;
  function voet() {
    var hier = nrVan(slugIn(location.pathname)), nav = document.createElement('nav');
    nav.className = 'nunki-nav'; nav.setAttribute('aria-label', T.verder);
    nav.style.cssText = 'display:block;position:relative;z-index:2;width:100%;height:min(100vh,760px);min-height:560px;background:' + Z[hier % N].bg;
    // een aanraking hier is niet voor de wand
    ['pointerdown', 'mousedown', 'touchstart', 'click', 'dblclick'].forEach(function (t) { nav.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
    var s = nav.attachShadow({ mode: 'open' }), css = document.createElement('link'), doos = document.createElement('div');
    css.rel = 'stylesheet'; css.href = "/nav.css?v=e3d477"; doos.style.cssText = 'height:100%;visibility:hidden'; doos.innerHTML = VORM;
    s.appendChild(css); s.appendChild(doos);
    // een letter in een schaduwboom moet bij het document zelf bekend zijn
    try { var f = new FontFace('Archivo', 'url(' + "/fonts/archivo.woff2?v=510b81" + ') format("woff2")', { weight: '100 900', stretch: '62% 125%', display: 'swap' }); document.fonts.add(f); } catch (e) {}
    css.onload = function () { doos.style.visibility = ''; window.NUNKI_ZOEKER = Zoeker(doos.firstElementChild, { voet: true, hier: hier, start: hier % N + 1 }); };
    // van wie het origineel is, tussen de wand en de zoeker
    var van = hier && Z[hier - 1];
    if (van && van.bron) {
      var p = document.createElement('div'), a = document.createElement('a');
      p.className = 'nunki-herkomst'; a.href = van.bron[1]; a.target = '_blank'; a.rel = 'noopener'; a.textContent = T.herkomst_link;
      p.style.cssText = 'position:relative;z-index:2;box-sizing:border-box;padding:40px clamp(20px,3.4vw,48px);font:450 21px/1.45 Archivo,"Helvetica Neue",Arial,sans-serif;letter-spacing:0;text-align:left;color:' + van.ink + ';background:' + van.bg;
      a.style.cssText = 'color:inherit;font-weight:600;text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:4px';
      p.append(van.bronzin + ' ', a);
      ['pointerdown', 'mousedown', 'touchstart', 'click'].forEach(function (t) { p.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
      document.body.appendChild(p);
    }
    document.body.appendChild(nav);
    // staat de zoeker in beeld, dan gaat de leeslaag van de wand aan de kant
    var st = document.createElement('style');
    st.textContent = 'html.nunki-voet :is(.nunki-lees,.nunki-tip){opacity:0!important;pointer-events:none!important}'; document.head.appendChild(st);
    var ver = 0, kijk = function () { ver = 0; document.documentElement.classList.toggle('nunki-voet', nav.getBoundingClientRect().top < innerHeight * 0.6); };
    addEventListener('scroll', function () { if (!ver) ver = requestAnimationFrame(kijk); }, { passive: true }); kijk();
  }
  if (document.body) voet(); else addEventListener('DOMContentLoaded', voet);
})();
