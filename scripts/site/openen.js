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
  var WANDEN = __WANDEN__, D = document.documentElement, buiten = null;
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
