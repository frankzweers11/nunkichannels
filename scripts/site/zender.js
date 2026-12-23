/* De zoeker, gemaakt door scripts/build.py uit scripts/site/zender.js en scripts/zenders.json.
   Niet met de hand aanpassen. Op de homepage staat de HTML er al; onder een wand
   maakt dit script hem zelf, in een eigen schaduwboom zodat de wand er niets van merkt. */
(function () {
  'use strict';
  var L = window.NUNKI_LANG === 'en' ? 'en' : 'nl';
  var Z = __DATA__[L], VRIJ = __VRIJ__, T = __T__[L], VORM = __VORM__[L];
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
    var naam = $('.zk-naam'), knop = $('.zk-knop'), knop2 = $('.zk-knop-2'), onder = $('.zk-sub p'), draai = $('.zk-draai'), schaal = $('.zk-schaal'), spoor = $('.zk-spoor'), bereik = $('input'), stem = $('.zk-stem');
    var namen = [].slice.call(el.querySelectorAll('.zk-namen a')), balk = [].slice.call(el.querySelectorAll('.zk-balk a'));
    var pos = opt.start, sprong = null, W = 0, H = 0, breed = true, gevraagd = 0, loopt = 0, sleep = false, toon = null, wt = 0, lt = 0, zichtbaar = !opt.voet, ac = null, vol = null, ruis = false;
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
    function vel(i) {
      var z = Z[i - 1], d = doek[i];
      if (d && d.width === cv.width && d.height === cv.height) return d;
      var f = z.img ? beste(i) : null;
      d = document.createElement('canvas'); d.width = cv.width; d.height = cv.height;
      var c = d.getContext('2d'); c.fillStyle = z.bg; c.fillRect(0, 0, d.width, d.height);
      if (z.img && !f) return d;
      if (f) { var p = plek(z, cv.width, cv.height); c.drawImage(f, p[0], p[1], p[2], p[3]); }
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
      var leeg = q.a > N && !q.f, aan = q.f || leeg;
      cv.style.opacity = aan ? 1 : 0;
      if (vol) vol.gain.setTargetAtTime(leeg ? 0.03 : Math.sin(Math.PI * q.f) * 0.05, ac.currentTime, 0.03);
      if (!aan) { bezig = false; if (gepakt) { delete doek[gepakt]; gepakt = 0; } return; }
      if (!W || !H) return;
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      if (!bezig) { bezig = true; pak(); }
      var s = leeg ? 1 : Math.sin(Math.PI * q.f), rust = kalm();
      if (rust) ctx.drawImage(vel(q.f < 0.5 ? q.a : q.b), 0, 0);
      else {
        var y = 0, k = 0, amp = s * s * W * 0.22, A = vel(q.a), B = vel(q.b);
        while (y < H) {
          var r = REPEN[k++ % 400], h = Math.min(H - y, Math.ceil(r.h)), b = q.f > r.t ? B : A, dx = Math.round(r.d * amp);
          ctx.drawImage(b, 0, y, W, h, dx, y, W, h);
          if (dx) ctx.drawImage(b, 0, y, W, h, dx > 0 ? dx - W : dx + W, y, W, h);
          y += h;
        }
      }
      var t = korrel(), ox = rust ? 0 : Math.random() * 256, oy = rust ? 0 : Math.random() * 256;
      ctx.globalAlpha = leeg ? 0.3 : s * 0.24;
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
      stoor(q);
      if (q.a > N && !q.f && !loopt) sneeuw();
      clearTimeout(lt);
      if (!q.f && nu.lus && !kalm() && !zuinig && zichtbaar) lt = setTimeout(function () { speelLus(nu); }, 350);
      if (!q.f && opt.vast) opt.vast(nu);
    }
    function vraag() { if (!gevraagd) gevraagd = requestAnimationFrame(teken); }
    function wissel(z) {
      toon = z;
      naam.textContent = z.naam; el.style.setProperty('--n', z.naam.length); onder.textContent = z.onder;
      open.hidden = knop.hidden = !z.slug;
      if (z.slug) { open.href = knop.href = z.url; knop.textContent = z.open; open.setAttribute('aria-label', z.open + ': ' + z.naam); }
      knop2.hidden = !z.scenes; if (z.scenes) knop2.href = z.scenes;
      if (z.img && W) {
        var f = beste(z.nr), p = plek(z, W, H), u = f ? f.src : z.img.k;
        if (img.src !== u) img.src = u;
        img.style.objectPosition = film.style.objectPosition = p[0].toFixed(1) + 'px ' + p[1].toFixed(1) + 'px';
      }
      if (film.dataset.nr && film.dataset.nr !== String(z.nr)) { film.classList.remove('aan'); film.pause(); }
      namen.concat(balk).forEach(function (a, i) { var is = i % N === z.nr - 1; if (a.classList.contains('is') !== is) { a.classList.toggle('is', is); is ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); } });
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
    var raf = 0;
    function zet(p) { sprong = null; pos = klem(p, 1, N + 1); laad(Math.round(pos)); vraag(); }
    function ga(doel, dur) {
      cancelAnimationFrame(raf); doel = klem(Math.round(doel), 1, N + 1);
      var van = pos, d = doel - van; laad(doel);
      if (kalm() || Math.abs(d) < 0.001) { sprong = null; pos = doel; vraag(); return; }
      // ver weg: niet alles ertussen langs, maar in één keer door de ruis
      var ver = Math.abs(d) > 1.6, D = dur || Math.min(1500, 520 + Math.abs(d) * 70), t0 = performance.now(), a = Math.round(van);
      (function stapje(t) {
        var u = klem((t - t0) / D, 0, 1), e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
        sprong = ver && u < 1 ? { a: a, b: doel, f: e } : null;
        pos = u < 1 ? van + d * e : doel;
        cancelAnimationFrame(gevraagd); teken();
        if (u < 1) raf = requestAnimationFrame(stapje);
      })(t0);
    }
    function stil() { cancelAnimationFrame(raf); sprong = null; }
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
    open.addEventListener('click', function (e) { if (sleep) e.preventDefault(); });
    var p1 = 0;
    draaiknop(draai, function () { stil(); p1 = pos; }, function (som) { zet(p1 + som / (Math.PI * 0.66)); }, function () { ga(pos, 360); },
      function () { var n = Math.round(pos) + 1; ga(n > N + 1 ? 1 : n); });
    // een naam of een kleur: erheen draaien. staat hij al aan, dan is het een gewone link
    namen.concat(balk).forEach(function (a, i) {
      a.addEventListener('click', function (e) {
        if (sleep) { e.preventDefault(); return; }
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (pos === i % N + 1 && !sprong)) return;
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

    // ---- de ruis tussen twee zenders, als je hem aanzet ----
    stem.addEventListener('click', function () {
      ruis = !ruis;
      if (ruis && !ac) {
        var A = window.AudioContext || window.webkitAudioContext; if (!A) return;
        ac = new A();
        var b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        var s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 0.6;
        vol = ac.createGain(); vol.gain.value = 0; s.connect(f); f.connect(vol); vol.connect(ac.destination); s.start();
      }
      if (ac) ruis ? ac.resume() : ac.suspend();
      stem.textContent = ruis ? T.ruis_aan : T.ruis_uit; stem.setAttribute('aria-pressed', ruis); vraag();
    });

    var taal = $('.zk-taal'), o = L === 'en' ? 'nl' : 'en';
    try { taal.href = window.NUNKI_HREF(o); } catch (e) {}
    taal.addEventListener('click', function (e) {
      if (!window.NUNKI_SETLANG || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault(); window.NUNKI_SETLANG(o);
    });

    function meet() {
      var w = beeld.clientWidth, h = beeld.clientHeight; if (!w || (w === W && h === H)) return;
      W = w; H = h; breed = matchMedia('(min-width:760px)').matches; doek = {}; volgorde = []; toon = null; laad(Math.round(pos)); teken();
    }
    if (window.ResizeObserver) new ResizeObserver(meet).observe(beeld); addEventListener('resize', meet);
    if (opt.voet && window.IntersectionObserver) new IntersectionObserver(function (r) {
      zichtbaar = r[r.length - 1].isIntersecting; if (zichtbaar) { toon = null; laad(Math.round(pos)); vraag(); } else film.pause();
    }, { rootMargin: '900px 0px' }).observe(el);
    else zichtbaar = true;
    if (kalmMq.addEventListener) kalmMq.addEventListener('change', vraag);
    addEventListener('pageshow', function (e) { if (e.persisted) { toon = null; vraag(); } });
    meet();
    return { ga: ga, pos: function () { return pos; }, el: el, alles: function () { for (var i = 1; i <= N; i++) haal(i, 'k'); } };
  }

  var nrVan = function (slug) { for (var i = 0; i < N; i++) if (Z[i].slug === slug) return i + 1; return 0; };
  var slugIn = function (pad) { var d = pad.split('/').filter(Boolean); if (d[0] === 'en') d.shift(); return d[0] || ''; };

  // ---- de homepage ----
  var thuis = document.querySelector('[data-zoeker]');
  if (thuis) {
    var start = nrVan(decodeURIComponent(location.hash.slice(1)));
    // wie van een wand komt, vindt de naald nog op die wand
    if (!start) try { var r = new URL(document.referrer); if (r.origin === location.origin) start = nrVan(slugIn(r.pathname)); } catch (e) {}
    var kleur = document.querySelector('meta[name=theme-color]');
    var z = Zoeker(thuis, {
      start: start || N,
      balkkleur: function (c) { if (kleur && kleur.content !== c) kleur.content = c; document.documentElement.style.background = c; },
      vast: function (z) { if (!location.hash && z.nr === (start || N)) return; var h = z.slug ? '#' + z.slug : location.pathname + location.search; if (location.hash !== (z.slug ? h : '')) try { history.replaceState(history.state, '', h); } catch (e) {} }
    });
    window.NUNKI_ZOEKER = z;
    addEventListener('hashchange', function () { var n = nrVan(decodeURIComponent(location.hash.slice(1))); if (n && n !== Math.round(z.pos())) z.ga(n); });
    addEventListener('keydown', function (e) {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || (e.target.closest && e.target.closest('input'))) return;
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); z.ga(Math.round(z.pos()) + d); }
    });
    addEventListener('load', function () { setTimeout(z.alles, 1200); });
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
    css.rel = 'stylesheet'; css.href = __CSS__; doos.style.cssText = 'height:100%;visibility:hidden'; doos.innerHTML = VORM;
    s.appendChild(css); s.appendChild(doos);
    // een letter in een schaduwboom moet bij het document zelf bekend zijn
    try { var f = new FontFace('Archivo', 'url(' + __LETTER__ + ') format("woff2")', { weight: '100 900', stretch: '62% 125%', display: 'swap' }); document.fonts.add(f); } catch (e) {}
    css.onload = function () { doos.style.visibility = ''; window.NUNKI_ZOEKER = Zoeker(doos.firstElementChild, { voet: true, start: hier % N + 1 }); };
    document.body.appendChild(nav);
    // staat de zoeker in beeld, dan gaan de leeslaag en het luidsprekertje van de wand aan de kant
    var st = document.createElement('style');
    st.textContent = 'html.nunki-voet :is(.nunki-lees,.nunki-snd,.nunki-tip){opacity:0!important;pointer-events:none!important}'; document.head.appendChild(st);
    var ver = 0, kijk = function () { ver = 0; document.documentElement.classList.toggle('nunki-voet', nav.getBoundingClientRect().top < innerHeight * 0.6); };
    addEventListener('scroll', function () { if (!ver) ver = requestAnimationFrame(kijk); }, { passive: true }); kijk();
  }
  if (document.body) voet(); else addEventListener('DOMContentLoaded', voet);
})();
