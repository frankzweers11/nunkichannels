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
      fetch(__FLITSEN__).then(function (r) { return r.arrayBuffer(); }).then(function (x) { return new Promise(function (ja, nee) { ac.decodeAudioData(x, ja, nee); }); }).then(function (b) { flarden = b; }).catch(function () {});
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
    css.rel = 'stylesheet'; css.href = __CSS__; doos.style.cssText = 'height:100%;visibility:hidden'; doos.innerHTML = VORM;
    s.appendChild(css); s.appendChild(doos);
    // een letter in een schaduwboom moet bij het document zelf bekend zijn
    try { var f = new FontFace('Archivo', 'url(' + __LETTER__ + ') format("woff2")', { weight: '100 900', stretch: '62% 125%', display: 'swap' }); document.fonts.add(f); } catch (e) {}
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
