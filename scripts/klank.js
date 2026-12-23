/* nunki:klank, door scripts/build.py inline in elke wand gezet (direct na het label,
   dus vóór de scripts van de wand zelf). Niet in de wanden bewerken, wel hier.

   Het geluid van de site, op elke wand hetzelfde:
   1. wie een wand opent vanuit de site, komt binnen met geluid. scripts/site/openen.js maakt
      tijdens die klik een AudioContext en leent hem uit (NUNKI_LEEN). Wie rechtstreeks op het
      adres komt, krijgt geluid bij de eerste aanraking: eerder mag het niet van de browser;
   2. één knop rechtsboven zegt wat een klik doet: 'geluid uit' als het klinkt, anders 'geluid aan';
   3. window.audio() is de afspraak met de wand: die functie zet zijn geluid aan (en opent
      zijn eigen begin, als hij dat heeft). Stil maken doet dit script, buiten de wand om.

   window.NUNKI_KLANK komt van build.py; geluid:false voor een wand zonder geluid. */
(function () {
  'use strict';
  var C = window.NUNKI_KLANK || { geluid: false };
  var W = function (nl, en) { return window.NUNKI_LANG === 'en' ? en : nl; };
  var N = window.NUNKI = { ctx: [], muted: false };
  // aan of uit op een wand gaat mee naar huis: de eigen stand van de radio daar (nunki:ruis) vervalt
  var bewaar = function (v) { try { if (v === undefined) return sessionStorage.getItem('nunki:geluid'); sessionStorage.setItem('nunki:geluid', v); sessionStorage.removeItem('nunki:ruis'); } catch (e) { return null; } };
  var gestart = false, sinds = -1e9, uitT = 0, slaapt = false, leen = null;
  try { if (parent !== window && parent.NUNKI_LEEN) leen = parent.NUNKI_LEEN(window); } catch (e) {}

  // ---- slapen: er ligt een andere wand overheen (scripts/site/openen.js) ----
  // de beeldjes staan dan in de wacht, zoals een browser doet met een tabblad dat je niet ziet
  var raf = window.requestAnimationFrame.bind(window), caf = window.cancelAnimationFrame.bind(window), rij = [], echt = {}, n = 0;
  window.requestAnimationFrame = function (f) { if (!slaapt) return raf(f); rij.push([--n, f]); return n; };
  window.cancelAnimationFrame = function (i) { if (i < 0) { rij = rij.filter(function (r) { return r[0] !== i; }); if (echt[i]) caf(echt[i]); } else caf(i); };
  N.slaap = function () { if (slaapt) return; slaapt = true; stil(); };
  N.wek = function () {
    if (!slaapt) return; slaapt = false; clearTimeout(uitT);
    var r = rij; rij = []; r.forEach(function (x) { echt[x[0]] = raf(x[1]); });
    if (gestart && !N.muted) N.ctx.forEach(function (k) { op(k); k.door(); });
  };

  // ---- elke AudioContext van de wand loopt langs één volumeknop ----
  var Echt = window.AudioContext || window.webkitAudioContext;
  window.NUNKI_AC = Echt;
  if (Echt) {
    var Langs = function (o) { var c = leen || (o === undefined ? new Echt() : new Echt(o)); leen = null; volg(c); return c; };
    Langs.prototype = Echt.prototype;
    try { window.AudioContext = Langs; if (window.webkitAudioContext) window.webkitAudioContext = Langs; } catch (e) {}
  }
  function volg(c) {
    // zonder dit speelt een iPhone met de stilknop aan helemaal niets
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    var k = { c: c, vol: c.createGain(), door: c.resume.bind(c) };
    k.vol.connect(c.destination);
    try { Object.defineProperty(c, 'destination', { configurable: true, get: function () { return k.vol; } }); } catch (e) {}
    c.resume = function () { return N.muted || slaapt ? Promise.resolve() : k.door(); };
    c.addEventListener('statechange', stand);
    N.ctx.push(k);
    if (N.muted) { k.vol.gain.value = 0; try { c.suspend(); } catch (e) {} } else if (performance.now() - sinds < 900) op(k);
    stand();
  }
  // langzaam open: wat zich in de stilte heeft opgespaard, is dan al uitgeklonken
  function op(k) {
    var g = k.vol.gain, t = k.c.currentTime;
    g.cancelScheduledValues(t); g.setValueAtTime(0, t); g.setValueAtTime(0, t + .25); g.linearRampToValueAtTime(1, t + 1.1);
  }
  function wandAan() {
    var f = function () { try { if (typeof window.audio === 'function') window.audio(); } catch (e) { console.warn('klank:', e); } };
    if (document.readyState === 'loading') addEventListener('DOMContentLoaded', f, { once: true }); else f();
  }
  function aan() {
    clearTimeout(uitT);
    var weer = N.muted; N.muted = false; gestart = true; sinds = performance.now(); bewaar('aan');
    N.ctx.forEach(function (k) { if (weer) op(k); if (!document.hidden) k.door(); });
    wandAan(); stand();
  }
  function uit() { N.muted = true; bewaar('uit'); stil(); stand(); }
  function stil() {
    clearTimeout(uitT);
    N.ctx.forEach(function (k) { var g = k.vol.gain, t = k.c.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + .18); });
    uitT = setTimeout(function () { N.ctx.forEach(function (k) { try { k.c.suspend(); } catch (e) {} }); }, 240);
  }
  N.aan = aan; N.uit = uit;

  // ---- de knop rechtsboven ----
  var knop = document.querySelector('.nunki-snd');
  // pas 'geluid uit' als er echt iets loopt: de browser kan het nog tegenhouden. een wand die zijn
  // eerste klank nog moet maken (haiku 5.5, adem) staat aan zodra jij hem hebt aangezet
  function klinktHet() { return !N.muted && (N.ctx.some(function (k) { return k.c.state === 'running'; }) || gestart && !N.ctx.length); }
  function stand() {
    if (!knop) return;
    var klinkt = klinktHet(), t = klinkt ? W('geluid uit', 'sound off') : W('geluid aan', 'sound on');
    if (knop.textContent !== t) knop.textContent = t;
  }
  if (C.geluid === false) return;
  if (knop) {
    knop.hidden = false; stand();
    // wat er stond toen je drukte: een wand kan door datzelfde drukken zelf al gaan klinken
    var stond = null;
    addEventListener('pointerdown', function (e) { stond = e.target.closest && e.target.closest('.nunki-snd') ? klinktHet() : null; }, { capture: true, passive: true });
    knop.addEventListener('click', function (e) { e.stopPropagation(); var was = stond === null || !e.detail ? klinktHet() : stond; stond = null; if (was) uit(); else aan(); });
  }
  // anders begint het geluid bij de eerste aanraking; en een browser die het geluid
  // in slaap heeft gebracht, wordt bij de volgende weer wakker
  ['pointerup', 'touchend', 'keydown'].forEach(function (n) {
    addEventListener(n, function (e) {
      if (N.muted || document.hidden || e.metaKey || e.ctrlKey || e.altKey || e.key === 'Tab' || e.key === 'Shift') return;
      if (e.target && e.target.closest && e.target.closest('.nunki-snd,.nunki-lng,.nunki-mark')) return;
      if (!gestart) aan(); else N.ctx.forEach(function (k) { if (k.c.state !== 'running') k.c.resume(); });
    }, { capture: true, passive: true });
  });

  // ---- binnenkomst ----
  // via 'open de wand' ligt er een AudioContext klaar die al mag spelen: meteen met geluid.
  // Wie het in dit bezoek uitzette, houdt het uit.
  if (bewaar() === 'uit') N.muted = true;
  if (leen && !N.muted) aan(); else stand();
})();
