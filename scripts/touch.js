/* nunki:touch, door scripts/build.py inline in elke wand gezet (direct na <body>,
   dus vóór de scripts van de wand zelf). Niet in de wanden bewerken, wel hier.

   Zorgt dat aanraking ook op telefoon en iPad overkomt (het geluid staat in klank.js):
   1. vinger even stilhouden en dan bewegen: je vinger is dan de hand (de muis) op
      de wand, en de pagina scrolt niet. loslaten en vegen scrolt weer gewoon;
   2. kantelen, schudden en het kompas: NUNKI.tilt {x,y}, het event 'nunki:shake',
      NUNKI.heading. pas na een eerste tik op de wand, en iOS vraagt eerst toestemming;
   3. NUNKI.buzz(ms): een tik voelbaar maken waar het toestel dat kan.

   De wand kiest via window.NUNKI_CFG (ook door build.py gezet):
   hand: 'move' (de vinger beweegt de muis), 'press' (ook ingedrukt, voor tekenen), 'off'
   motion: true als de wand iets met kantelen of schudden doet
   shake: 'tap' = schudden is een tik midden in beeld, 'own' = de wand luistert zelf
          naar 'nunki:shake'. */
(function () {
  'use strict';
  // the words, in the language chosen for the site (set by the mark block, nunki:lang)
  var W = function (nl, en) { return window.NUNKI_LANG === 'en' ? en : nl; };
  var C = window.NUNKI_CFG || {};
  var N = window.NUNKI = Object.assign(window.NUNKI || {}, { tilt: { x: 0, y: 0, on: false }, heading: null, hand: false, buzz: buzz, motion: motionOn });
  var coarse = matchMedia('(pointer:coarse)').matches || (navigator.maxTouchPoints > 0 && 'ontouchstart' in window);
  N.touch = coarse;
  var store = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };

  // ---- 3. a tap you can feel ----
  var sw = null;
  function buzz(ms) {
    try {
      if (navigator.vibrate) { navigator.vibrate(ms || 10); return; }
      // safari on the iphone has no vibrate, but a switch that is flipped gives a small tick
      if (!coarse) return;
      if (!sw) {
        sw = document.createElement('label');
        sw.setAttribute('aria-hidden', 'true');
        sw.style.cssText = 'position:fixed;left:-99px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
        var i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1;
        sw.appendChild(i); document.body.appendChild(sw);
        // the switch's own clicks must not reach the wall, or every tap counts three times
        var stop = function (e) { e.stopPropagation(); };
        sw.addEventListener('click', stop); i.addEventListener('click', stop);
      }
      sw.click();
    } catch (e) {}
  }

  if (!coarse) return;
  var css = document.createElement('style');
  css.textContent =
    'html{touch-action:manipulation}body{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}' +
    '.nunki-tip{position:fixed;z-index:61;right:clamp(10px,1.5vw,22px);bottom:max(14px,env(safe-area-inset-bottom));max-width:min(78vw,340px);padding:10px 18px;border-radius:22px;' +
    'font:500 16px/1.3 Archivo,"Helvetica Neue",Arial,sans-serif;color:var(--nunki-ink);background:var(--nunki-bg);' +
    'opacity:0;transform:translateY(6px);transition:opacity .5s,transform .5s;pointer-events:none}' +
    '.nunki-tip.on{opacity:1;transform:none}' +
    '.nunki-hand{position:fixed;z-index:59;left:0;top:0;width:76px;height:76px;margin:-38px 0 0 -38px;border-radius:50%;pointer-events:none;opacity:0;transform:scale(.6);transition:opacity .25s,transform .25s;' +
    'box-shadow:0 0 0 2px rgba(255,248,228,.75),0 0 24px 6px rgba(255,226,160,.35),inset 0 0 18px rgba(255,236,190,.35)}' +
    '.nunki-hand.on{opacity:1;transform:scale(1)}' +
    '@media print{.nunki-tip,.nunki-hand{display:none}}';
  document.head.appendChild(css);

  // ---- the first two visits: say once what a still finger does ----
  var seen = +(store('nunki:touchtip') || 0);
  if (seen < 2 && C.hand && C.hand !== 'off') {
    var say = function () {
      store('nunki:touchtip', String(seen + 1));
      var tip = document.createElement('div'); tip.className = 'nunki-tip'; tip.setAttribute('aria-live', 'polite'); document.body.appendChild(tip);
      tip.textContent = W('houd je vinger even stil en beweeg: dan voelt de wand je hand', 'hold your finger still for a moment, then move: the wall feels your hand');
      setTimeout(function () { tip.classList.add('on'); }, 60);
      setTimeout(function () { tip.classList.remove('on'); setTimeout(function () { tip.remove(); }, 600); }, 5200);
    };
    setTimeout(say, 6000);
  }

  // ---- 1. a finger that is held still becomes the hand ----
  var mode = C.hand || 'off';
  if (mode !== 'off') {
    var ring = document.createElement('div'); ring.className = 'nunki-hand'; document.body.appendChild(ring);
    var st = null, timer = 0, last = null;
    var skip = function (el) { return el && el.closest && el.closest('a,button,nav,input,label,select,textarea,summary'); };
    var fire = function (type, x, y, buttons) {
      var el = document.elementFromPoint(x, y) || document.body, o = { bubbles: true, cancelable: true, view: window, clientX: x, clientY: y, screenX: x, screenY: y, button: type === 'pointermove' ? -1 : 0, buttons: buttons };
      try { el.dispatchEvent(new PointerEvent(type, Object.assign({ pointerType: 'mouse', pointerId: 1, isPrimary: true }, o))); } catch (e) {}
      var mt = type === 'pointermove' ? 'mousemove' : type === 'pointerdown' ? 'mousedown' : 'mouseup';
      try { el.dispatchEvent(new MouseEvent(mt, o)); } catch (e) {}
    };
    var start = function () {
      if (!st) return;
      st.on = true; N.hand = true;
      ring.style.left = st.x + 'px'; ring.style.top = st.y + 'px'; ring.classList.add('on');
      fire('pointermove', st.x, st.y, 0);
      if (mode === 'press') fire('pointerdown', st.x, st.y, 1);
      last = [st.x, st.y];
      buzz(8);
    };
    var end = function () {
      clearTimeout(timer);
      if (st && st.on) {
        if (mode === 'press' && last) fire('pointerup', last[0], last[1], 0);
        try { document.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: null })); } catch (e) {}
        ring.classList.remove('on'); N.hand = false;
      }
      st = null;
    };
    addEventListener('touchstart', function (e) {
      end();
      if (e.touches.length !== 1 || skip(e.target)) return;
      var t = e.touches[0];
      st = { x: t.clientX, y: t.clientY, on: false };
      timer = setTimeout(start, C.holdMs || 280);
    }, { passive: true });
    addEventListener('touchmove', function (e) {
      if (!st) return;
      var t = e.touches[0];
      if (!st.on) { if (e.touches.length > 1 || Math.hypot(t.clientX - st.x, t.clientY - st.y) > 10) end(); return; }
      if (e.cancelable) e.preventDefault();
      ring.style.left = t.clientX + 'px'; ring.style.top = t.clientY + 'px';
      last = [t.clientX, t.clientY];
      fire('pointermove', t.clientX, t.clientY, mode === 'press' ? 1 : 0);
    }, { passive: false });
    addEventListener('touchend', end, { passive: true });
    addEventListener('touchcancel', end, { passive: true });
    addEventListener('scroll', function () { if (st && !st.on) end(); }, { passive: true });
  }

  // ---- 2. tilt, shake, compass ----
  var asked = false;
  function motionOn() {
    if (asked || !C.motion) return;
    asked = true;
    var go = function () {
      addEventListener('deviceorientation', function (e) {
        if (e.beta == null) return;
        var a = (screen.orientation && screen.orientation.angle) || window.orientation || 0, g = e.gamma / 40, b = (e.beta - 40) / 40;
        var x = a === 90 ? b : a === -90 || a === 270 ? -b : a === 180 ? -g : g, y = a === 90 ? -g : a === -90 || a === 270 ? g : a === 180 ? -b : b;
        N.tilt.x = Math.max(-1, Math.min(1, x)); N.tilt.y = Math.max(-1, Math.min(1, y)); N.tilt.on = true;
        if (e.webkitCompassHeading != null) N.heading = e.webkitCompassHeading; else if (e.absolute && e.alpha != null) N.heading = (360 - e.alpha) % 360;
      });
      var prev = null, lastShake = 0;
      addEventListener('devicemotion', function (e) {
        var g = e.accelerationIncludingGravity; if (!g || g.x == null) return;
        if (prev) {
          var d = Math.abs(g.x - prev[0]) + Math.abs(g.y - prev[1]) + Math.abs(g.z - prev[2]), now = Date.now();
          if (d > 22 && now - lastShake > 700) { lastShake = now; dispatchEvent(new CustomEvent('nunki:shake', { detail: { power: Math.min(1, (d - 22) / 30 + .3) } })); }
        }
        prev = [g.x, g.y, g.z];
      });
    };
    try {
      var DM = window.DeviceMotionEvent, DO = window.DeviceOrientationEvent;
      if (DM && typeof DM.requestPermission === 'function') {
        var ps = [DM.requestPermission()];
        if (DO && typeof DO.requestPermission === 'function') ps.push(DO.requestPermission());
        Promise.all(ps).then(function (r) { if (r[0] === 'granted') go(); }).catch(function () {});
      } else if (DM || DO) go();
    } catch (e) {}
  }
  // shaking, where the wall has nothing of its own for it: a tap in the middle of the view
  if (C.shake === 'tap') addEventListener('nunki:shake', function () {
    if (document.hidden) return;
    var x = innerWidth * (.5 + (Math.random() - .5) * .3), y = innerHeight * (.5 + (Math.random() - .5) * .3);
    var el = document.elementFromPoint(x, y);
    if (!el || (el.closest && el.closest('a,button,nav'))) return;
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window, clientX: x, clientY: y }));
  });
  // every tap on the wall is a small tick you can feel
  var tap = null;
  addEventListener('touchstart', function (e) { var t = e.touches[0]; tap = e.touches.length === 1 ? { x: t.clientX, y: t.clientY, t: Date.now() } : null; }, { passive: true });
  addEventListener('touchend', function (e) {
    var t = e.changedTouches[0], d = tap; tap = null;
    if (!d || !t || Date.now() - d.t > 600 || Math.hypot(t.clientX - d.x, t.clientY - d.y) > 12) return;
    if (e.target && e.target.closest && e.target.closest('a,nav,input,select,textarea')) return;
    buzz(6);
  }, { passive: true });
  // the first real tap on the wall may ask for motion (it has to come from a finger)
  if (C.motion) addEventListener('touchend', function f(e) {
    if (e.target && e.target.closest && e.target.closest('a,nav,.nunki-bar')) return;
    removeEventListener('touchend', f);
    motionOn();
  }, { passive: true });
})();
