/* ==========================================================================
   Solmont Fragancias — motion.js
   Movimiento de lujo sin librerías: revelados, texto dividido, cortinas,
   parallax, tilt, magnetismo, trazos, marquesinas, partículas doradas,
   precarga, barra de progreso, cursor y ondas en botones.

   Robustez
   - Añade html.motion-ready al iniciar; los estados ocultos viven solo ahí.
   - Si la inicialización no termina (error), un vigilante quita motion-ready
     a los 3 s y todo queda visible.
   - prefers-reduced-motion: sin precarga, cursor, parallax, tilt, imán ni
     partículas; los revelados se muestran al instante.
   - Pantallas táctiles: sin cursor, tilt, imán ni parallax por puntero.
   - Un solo bucle rAF compartido que se detiene cuando no hay trabajo y
     cuando la pestaña está oculta.
   Funciona cargado en <head> (sin defer) o al final con defer.
   ========================================================================== */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var SCRIPT_SRC = (doc.currentScript && doc.currentScript.src) || '';
  if (root.classList.contains('motion-ready')) return; // evita doble carga

  root.classList.add('motion-ready');

  /* Vigilante: si el arranque no confirma "ok" en 3 s, se apaga la capa de movimiento */
  var api = window.SolmontMotion = { ok: false, version: '3.0' };
  var watchdog = setTimeout(function () {
    if (!api.ok) {
      root.classList.remove('motion-ready', 'm-intro', 'm-intro-live', 'has-cursor');
      var pre = doc.querySelector('.m-preloader');
      if (pre && pre.parentNode) pre.parentNode.removeChild(pre);
    }
  }, 3000);

  /* ---------- Entorno ---------- */
  function mq(q) {
    try { return window.matchMedia(q); } catch (e) { return { matches: false, addEventListener: null }; }
  }
  function onMq(m, fn) {
    if (!m) return;
    if (m.addEventListener) m.addEventListener('change', fn);
    else if (m.addListener) m.addListener(fn);
  }
  var mReduce = mq('(prefers-reduced-motion: reduce)');
  var mFine = mq('(hover: hover) and (pointer: fine)');
  var env = {
    reduce: !!mReduce.matches,
    fine: !!mFine.matches,
    small: function () { return window.innerWidth < 768; }
  };
  api.env = env;
  var SUPPORTS_TRANSLATE = !!(window.CSS && CSS.supports && CSS.supports('translate', '1px 1px'));
  var HAS_IO = 'IntersectionObserver' in window;

  /* ---------- Utilidades ---------- */
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
  function num(v, d) { var n = parseFloat(v); return isNaN(n) ? d : n; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function safe(name, fn) {
    try { fn(); } catch (err) {
      if (window.console && console.warn) console.warn('[SolmontMotion] ' + name + ':', err);
    }
  }
  function ready(fn) {
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', fn, { once: true });
    else fn();
  }
  /* Factor de suavizado independiente de los FPS (k = fracción por cuadro a 60 fps) */
  function ease(k, dt) { return 1 - Math.pow(1 - k, dt / 16.667); }

  /* ---------- Bucle rAF compartido ---------- */
  var Ticker = (function () {
    var tasks = [];
    var raf = 0;
    var last = 0;
    function frame(now) {
      raf = 0;
      var dt = Math.min(Math.max(now - last, 1), 64);
      last = now;
      for (var i = tasks.length - 1; i >= 0; i--) {
        var keep = false;
        try { keep = tasks[i](dt, now); } catch (err) {
          if (window.console) console.warn('[SolmontMotion] tick:', err);
        }
        if (!keep) tasks.splice(i, 1);
      }
      if (tasks.length && !doc.hidden) raf = requestAnimationFrame(frame);
    }
    function start() {
      if (!raf && !doc.hidden && tasks.length) {
        last = (window.performance && performance.now) ? performance.now() : Date.now();
        raf = requestAnimationFrame(frame);
      }
    }
    doc.addEventListener('visibilitychange', function () {
      if (doc.hidden) { if (raf) cancelAnimationFrame(raf); raf = 0; }
      else start();
    });
    return {
      add: function (fn) { if (tasks.indexOf(fn) === -1) tasks.push(fn); start(); },
      has: function (fn) { return tasks.indexOf(fn) !== -1; }
    };
  })();

  /* ---------- Compositor de desplazamientos por elemento ----------
     translate (parallax + profundidad) y transform (tilt + imán) se escriben
     una sola vez por cuadro y nunca pisan las transiciones de revelado. */
  var states = typeof WeakMap === 'function' ? new WeakMap() : null;
  function st(el) {
    var s = states && states.get(el);
    if (!s) {
      s = { px: 0, py: 0, sy: 0, mx: 0, my: 0, rx: 0, ry: 0, lift: 0, tr: '', tf: '' };
      if (states) states.set(el, s);
    }
    return s;
  }
  function writeTranslate(el, s) {
    var x = s.px, y = s.py + s.sy;
    var v = (Math.abs(x) < 0.05 && Math.abs(y) < 0.05) ? '' :
      (SUPPORTS_TRANSLATE ? x.toFixed(2) + 'px ' + y.toFixed(2) + 'px' : 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0)');
    if (v === s.tr) return;
    s.tr = v;
    if (SUPPORTS_TRANSLATE) el.style.translate = v;
    else el.style.transform = v; // navegadores sin "translate": usa transform (sin tilt en esos)
  }
  function writeTransform(el, s) {
    var idle = Math.abs(s.mx) < 0.05 && Math.abs(s.my) < 0.05 && Math.abs(s.rx) < 0.02 && Math.abs(s.ry) < 0.02 && Math.abs(s.lift) < 0.05;
    var v = idle ? '' :
      'perspective(1000px) translate3d(' + s.mx.toFixed(2) + 'px,' + (s.my - s.lift).toFixed(2) + 'px,0) rotateX(' +
      s.rx.toFixed(3) + 'deg) rotateY(' + s.ry.toFixed(3) + 'deg)';
    if (v === s.tf) return;
    s.tf = v;
    el.style.transform = v;
  }

  /* ---------- Precarga ---------- */
  var INTRO_KEY = 'solmont-intro-v3';
  var intro = { active: false, done: true, waiters: [] };
  function whenIntroDone(fn) { if (intro.done) fn(); else intro.waiters.push(fn); }
  function releaseIntro() {
    if (intro.done) return;
    intro.done = true;
    var w = intro.waiters; intro.waiters = [];
    w.forEach(function (fn) { safe('intro-waiter', fn); });
  }
  api.whenIntroDone = whenIntroDone;

  (function decideIntro() {
    var seen = false;
    try { seen = window.sessionStorage.getItem(INTRO_KEY) === '1'; } catch (e) { seen = true; }
    if (env.reduce || seen) return;
    intro.active = true;
    intro.done = false;
    root.classList.add('m-intro'); // tapa obsidiana instantánea (CSS) mientras llega el DOM
    // Seguro total: pase lo que pase, los revelados se liberan a los 3.2 s
    setTimeout(releaseIntro, 1800);
  })();

  /* Ruta del monograma relativa a este script (js/motion.js -> assets/img/logo/…) */
  function logoSrc() {
    var rel = 'assets/img/logo/solmont-monogram.svg';
    var clean = SCRIPT_SRC.replace(/[?#].*$/, '');
    if (!/\/js\/[^\/]+$/.test(clean)) return rel;
    return clean.replace(/js\/[^\/]+$/, '') + rel;
  }

  function runPreloader() {
    if (!intro.active) return;
    var t0 = Date.now();
    var el = doc.createElement('div');
    el.className = 'm-preloader';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML =
      '<div class="m-preloader__inner">' +
        '<img class="m-preloader__logo" alt="" width="120" height="120">' +
        '<span class="m-preloader__line"><span></span></span>' +
        '<span class="m-preloader__word">Solmont · Fragancias</span>' +
      '</div>';
    var img = el.querySelector('img');
    img.addEventListener('error', function () { img.style.display = 'none'; });
    img.src = logoSrc();
    doc.body.appendChild(el);
    root.classList.add('m-intro-live');
    if ('inert' in el) el.inert = true;

    var leaving = false;
    function leave() {
      if (leaving) return;
      leaving = true;
      try { window.sessionStorage.setItem(INTRO_KEY, '1'); } catch (e) { /* modo privado */ }
      requestAnimationFrame(function () {
        el.classList.add('is-leaving');
        // Los revelados del hero arrancan mientras la cortina sube
        setTimeout(releaseIntro, 120);
        setTimeout(function () {
          if (el.parentNode) el.parentNode.removeChild(el);
          root.classList.remove('m-intro', 'm-intro-live');
        }, 800);
      });
    }
    var MIN = 600; // la línea dorada termina de llenarse (corto: la portada debe verse en ~1 s)
    function onLoad() { setTimeout(leave, Math.max(0, MIN - (Date.now() - t0))); }
    if (doc.readyState === 'complete') onLoad();
    else window.addEventListener('load', onLoad, { once: true });
    setTimeout(leave, 1200); // máximo absoluto
    api.skipIntro = leave;
  }

  /* ======================================================================
     Revelados, texto dividido, cortinas y trazos
     ====================================================================== */
  var REVEAL_SEL = '[data-reveal], [data-split], .reveal';
  var revealed = typeof WeakSet === 'function' ? new WeakSet() : null;
  function isRevealed(el) { return revealed ? revealed.has(el) : el.classList.contains('is-revealed'); }
  function markRevealed(el) { if (revealed) revealed.add(el); }
  var targets = [];
  var splits = [];
  var io = null;
  var queue = [];
  var flushScheduled = false;

  /* --- Texto dividido --- */
  var GRAPHEME = null;
  try { GRAPHEME = new RegExp('\\P{M}\\p{M}*', 'gu'); } catch (e) { GRAPHEME = null; }
  function graphemes(str) {
    if (GRAPHEME) { GRAPHEME.lastIndex = 0; return str.match(GRAPHEME) || []; }
    return Array.from ? Array.from(str) : str.split('');
  }
  function piece(cls, text, idx) {
    var s = doc.createElement('span');
    s.className = cls;
    s.setAttribute('aria-hidden', 'true');
    if (text != null) s.textContent = text;
    if (idx != null) s.style.setProperty('--i', idx);
    return s;
  }
  function splitTextNode(str, mode, counter) {
    var frag = doc.createDocumentFragment();
    str.split(/(\s+)/).forEach(function (part) {
      if (!part) return;
      if (/^\s+$/.test(part)) { frag.appendChild(doc.createTextNode(part)); return; }
      if (mode === 'words') {
        frag.appendChild(piece('m-piece', part, counter.i++));
      } else {
        var word = piece('m-word');
        graphemes(part).forEach(function (ch) { word.appendChild(piece('m-piece', ch, counter.i++)); });
        frag.appendChild(word);
      }
    });
    return frag;
  }
  function walkSplit(node, mode, counter) {
    Array.prototype.slice.call(node.childNodes).forEach(function (child) {
      if (child.nodeType === 3) {
        if (child.nodeValue) node.replaceChild(splitTextNode(child.nodeValue, mode, counter), child);
      } else if (child.nodeType === 1) {
        var tag = child.tagName.toLowerCase();
        if (tag === 'br' || tag === 'svg' || tag === 'img' || tag === 'script' || tag === 'style' ||
            child.hasAttribute('data-no-split') || child.classList.contains('sr-only')) return;
        walkSplit(child, mode, counter); // <em>, <span>…: se conservan y se divide su texto
      }
    });
  }
  function splitEl(el) {
    if (el.__mSplit) return;
    var mode = el.getAttribute('data-split') === 'chars' ? 'chars' : 'words';
    var text = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!text) return;
    var original = doc.createDocumentFragment();
    Array.prototype.forEach.call(el.childNodes, function (n) { original.appendChild(n.cloneNode(true)); });
    var counter = { i: 0 };
    walkSplit(el, mode, counter);
    var rec = { el: el, original: original, count: counter.i, mode: mode, label: false, sr: null, timer: 0 };
    // Lectores de pantalla: aria-label en encabezados; copia oculta en el resto (aria-label no aplica a <p>/<span>)
    if (/^H[1-6]$/.test(el.tagName) || el.hasAttribute('role')) {
      if (!el.hasAttribute('aria-label')) { el.setAttribute('aria-label', text); rec.label = true; }
    } else {
      var sr = doc.createElement('span');
      sr.className = 'm-sr';
      sr.textContent = text;
      el.insertBefore(sr, el.firstChild);
      rec.sr = sr;
    }
    var step = num(el.getAttribute('data-split-step'), mode === 'chars' ? 55 : 70);
    el.style.setProperty('--split-step', step + 'ms');
    rec.step = step;
    el.__mSplit = rec;
    splits.push(rec);
  }
  function unsplit(rec) {
    var el = rec.el;
    if (!el.__mSplit) return;
    clearTimeout(rec.timer);
    while (el.firstChild) el.removeChild(el.firstChild);
    el.appendChild(rec.original);
    if (rec.label) el.removeAttribute('aria-label');
    el.style.removeProperty('--split-step');
    el.style.removeProperty('--split-delay');
    el.__mSplit = null;
  }

  /* --- Cortina dorada sobre imágenes [data-reveal="mask"] --- */
  function prepMask(el) {
    var host = el.tagName === 'IMG' ? el.parentElement : el;
    if (!host || host.querySelector(':scope > .m-mask')) return;
    var cs = getComputedStyle(host);
    if (cs.position === 'static') host.style.position = 'relative';
    if (cs.overflow === 'visible') host.style.overflow = 'hidden';
    var m = doc.createElement('span');
    m.className = 'm-mask';
    m.setAttribute('aria-hidden', 'true');
    m.innerHTML = '<span class="m-mask__veil"></span><span class="m-mask__edge"></span>';
    host.appendChild(m);
    el.__mMask = m;
  }

  /* --- Trazos SVG [data-draw] --- */
  var GEOM = 'path, line, polyline, polygon, circle, ellipse, rect';
  function drawTargets(scope) {
    var list = [];
    $all('[data-draw]', scope).concat(scope.matches && scope.matches('[data-draw]') ? [scope] : []).forEach(function (d) {
      if (d.tagName.toLowerCase() === 'svg') list = list.concat($all(GEOM, d));
      else list.push(d);
    });
    return list;
  }
  function pathLength(p) {
    try { var L = p.getTotalLength(); if (L > 0) return L; } catch (e) { /* sin soporte */ }
    if (p.tagName.toLowerCase() === 'line') {
      var dx = num(p.getAttribute('x2'), 0) - num(p.getAttribute('x1'), 0);
      var dy = num(p.getAttribute('y2'), 0) - num(p.getAttribute('y1'), 0);
      return Math.sqrt(dx * dx + dy * dy) || 1;
    }
    return 1200;
  }
  function prepDraw(p) {
    if (p.__mDraw) return;
    var L = Math.ceil(pathLength(p)) + 2;
    p.__mDraw = L;
    p.style.strokeDasharray = L + ' ' + L;
    p.style.strokeDashoffset = String(L);
    p.style.setProperty('--draw-dur', (num(p.getAttribute('data-duration'), clamp(L / 360, 0.9, 2.2) * 1000) / 1000) + 's');
    p.classList.add('m-drawing');
  }
  function playDraws(scope, delay) {
    drawTargets(scope).forEach(function (p) {
      if (!p.__mDraw || p.__mDrawn) return;
      p.__mDrawn = true;
      p.style.setProperty('--draw-delay', (delay + num(p.getAttribute('data-delay'), 0)) + 'ms');
      p.style.strokeDashoffset = '0';
    });
  }
  function finishDraws() {
    $all('.m-drawing').forEach(function (p) {
      p.classList.remove('m-drawing');
      p.style.strokeDasharray = '';
      p.style.strokeDashoffset = '';
    });
  }

  /* --- Revelar un elemento --- */
  function reveal(el, delay) {
    if (isRevealed(el)) return;
    markRevealed(el);
    delay = delay || 0;
    var rec = el.__mSplit;
    if (rec) {
      el.style.setProperty('--split-delay', delay + 'ms');
      el.classList.add('is-split-in');
      rec.timer = setTimeout(function () { unsplit(rec); }, delay + rec.count * rec.step + 1300);
    } else if (el.hasAttribute('data-split')) {
      el.classList.add('is-split-in');
    }
    if (el.hasAttribute('data-reveal') || el.classList.contains('reveal')) {
      el.style.setProperty('--reveal-delay', delay + 'ms');
      if (el.__mMask) el.__mMask.style.setProperty('--reveal-delay', delay + 'ms');
      el.classList.add('is-revealed', 'is-visible');
      var isMask = el.getAttribute('data-reveal') === 'mask';
      if (el.__mMask) el.__mMask.classList.add('is-open');
      setTimeout(function () {
        el.classList.add('is-done');
        el.style.removeProperty('--reveal-delay');
        if (el.__mMask && el.__mMask.parentNode) el.__mMask.parentNode.removeChild(el.__mMask);
        el.__mMask = null;
      }, delay + (isMask ? 2100 : 1400));
    }
    playDraws(el, delay + 120);
  }
  api.reveal = function (el) { reveal(el, 0); };

  /* Escalonado por lote: los hijos de [data-stagger] que entran juntos se suceden */
  function baseDelay(el) {
    var d = num(el.getAttribute('data-delay'), NaN);
    if (!isNaN(d)) return d;
    if (el.hasAttribute('data-split') && el.closest && el.closest('[data-hero]')) {
      var heroSplits = $all('[data-hero] [data-split]');
      return 120 + Math.max(0, heroSplits.indexOf(el)) * 380;
    }
    return 0;
  }
  function flush() {
    flushScheduled = false;
    if (!intro.done) return; // se vuelve a llamar al terminar la precarga
    var batch = queue.splice(0, queue.length);
    var counters = typeof Map === 'function' ? new Map() : null;
    batch.forEach(function (el) {
      var delay = baseDelay(el);
      var parent = el.parentElement;
      if (parent && parent.hasAttribute('data-stagger') && counters) {
        var n = counters.get(parent) || 0;
        delay += n * num(parent.getAttribute('data-stagger'), 90);
        counters.set(parent, n + 1);
      }
      reveal(el, delay);
    });
  }
  function enqueue(el) {
    if (isRevealed(el) || queue.indexOf(el) !== -1) return;
    queue.push(el);
    if (!flushScheduled) { flushScheduled = true; whenIntroDone(function () { setTimeout(flush, 0); }); }
  }
  function sortByDom(a, b) {
    return a.compareDocumentPosition(b) & 4 ? -1 : 1; // DOCUMENT_POSITION_FOLLOWING
  }

  function revealEverythingNow() {
    targets.forEach(function (el) {
      markRevealed(el);
      el.classList.add('is-revealed', 'is-visible', 'is-done', 'is-split-in');
      if (el.__mMask && el.__mMask.parentNode) el.__mMask.parentNode.removeChild(el.__mMask);
      el.__mMask = null;
    });
    splits.slice().forEach(unsplit);
    finishDraws();
  }
  api.revealAll = revealEverythingNow;

  function initReveals() {
    targets = $all(REVEAL_SEL);
    // Trazos sueltos (fuera de un [data-reveal]) se observan por su <svg>
    $all('[data-draw]').forEach(function (d) {
      var host = d.ownerSVGElement || d;
      if (!host.closest('[data-reveal], [data-split]') && targets.indexOf(host) === -1) targets.push(host);
    });
    if (env.reduce) { revealEverythingNow(); return; }

    targets.forEach(function (el) {
      safe('split', function () { if (el.hasAttribute('data-split')) splitEl(el); });
      safe('mask', function () { if (el.getAttribute('data-reveal') === 'mask') prepMask(el); });
    });
    safe('draw', function () { drawTargets(doc).forEach(prepDraw); });

    if (!HAS_IO) { targets.forEach(function (el) { reveal(el, 0); }); return; }
    io = new IntersectionObserver(function (entries) {
      var hits = [];
      entries.forEach(function (e) {
        if (e.isIntersecting) { hits.push(e.target); io.unobserve(e.target); }
      });
      hits.sort(sortByDom).forEach(enqueue);
    }, { threshold: 0, rootMargin: '0px 0px -10% 0px' });
    targets.forEach(function (el) { io.observe(el); });

    // Seguro: 4 s después de la precarga, todo lo que esté arriba del pliegue se muestra
    whenIntroDone(function () {
      setTimeout(function () {
        var vh = window.innerHeight;
        targets.forEach(function (el) {
          if (isRevealed(el)) return;
          var r = el.getBoundingClientRect();
          if (r.top < vh && (r.width || r.height)) { if (io) io.unobserve(el); reveal(el, 0); }
        });
      }, 4000);
    });
    window.addEventListener('beforeprint', revealEverythingNow);
  }

  /* ======================================================================
     Scroll: barra de progreso, parallax y marquesinas
     ====================================================================== */
  var Scroll = { y: 0, lastY: 0, vh: 0, docH: 0, vel: 0, items: [], marquees: [], rate: 1, bar: null, task: null };

  function measureScroll() {
    Scroll.vh = window.innerHeight;
    Scroll.docH = Math.max(doc.documentElement.scrollHeight, doc.body ? doc.body.scrollHeight : 0);
    var y = window.pageYOffset || 0;
    Scroll.items.forEach(function (it) {
      var s = st(it.el);
      var r = it.el.getBoundingClientRect();
      it.top = r.top + y - (s.py + s.sy); // posición sin el desplazamiento propio
      it.h = r.height;
    });
  }

  function scrollTask(dt) {
    var y = window.pageYOffset || 0;
    var dy = y - Scroll.lastY;
    Scroll.lastY = y;
    // Barra de progreso
    if (Scroll.bar) {
      var max = Math.max(1, Scroll.docH - Scroll.vh);
      Scroll.bar.style.transform = 'scaleX(' + clamp(y / max, 0, 1).toFixed(4) + ')';
    }
    // Parallax ligado al scroll
    var active = false;
    if (!env.reduce) {
      var mid = y + Scroll.vh / 2;
      var factor = env.small() ? 0.6 : 1;
      Scroll.items.forEach(function (it) {
        if (it.top + it.h < y - 200 || it.top > y + Scroll.vh + 200) return; // fuera de pantalla
        var s = st(it.el);
        s.sy = -((it.top + it.h / 2) - mid) * it.speed * factor;
        writeTranslate(it.el, s);
      });
    }
    // Marquesinas: aceleran con la velocidad del scroll y vuelven suaves a 1×
    if (Scroll.marquees.length && !env.reduce) {
      var v = Math.abs(dy) / dt; // px por ms
      var target = 1 + Math.min(v * 2.2, 5);
      Scroll.rate = lerp(Scroll.rate, target, ease(target > Scroll.rate ? 0.25 : 0.06, dt));
      if (Math.abs(Scroll.rate - 1) < 0.01) Scroll.rate = 1;
      Scroll.marquees.forEach(function (m) {
        if (m.anims.length === 0 && m.el.getAnimations) m.anims = m.el.getAnimations();
        m.anims.forEach(function (a) {
          if (Math.abs(a.playbackRate - Scroll.rate) > 0.005) a.playbackRate = Scroll.rate;
        });
      });
      if (Scroll.rate !== 1) active = true;
    }
    return active || dy !== 0;
  }

  function initScroll() {
    var bar = doc.createElement('div');
    bar.className = 'm-progress';
    bar.setAttribute('aria-hidden', 'true');
    bar.innerHTML = '<div class="m-progress__bar"></div>';
    doc.body.appendChild(bar);
    Scroll.bar = bar.firstChild;

    Scroll.items = $all('[data-parallax]').map(function (el) {
      return { el: el, speed: num(el.getAttribute('data-parallax'), 0.1), top: 0, h: 0 };
    });
    Scroll.marquees = $all('[data-marquee]').map(function (el) { return { el: el, anims: [] }; });

    measureScroll();
    Scroll.lastY = window.pageYOffset || 0;
    Scroll.task = scrollTask;
    Ticker.add(scrollTask);

    window.addEventListener('scroll', function () { Ticker.add(scrollTask); }, { passive: true });
    var rT = 0;
    function remeasure() {
      clearTimeout(rT);
      rT = setTimeout(function () { measureScroll(); Ticker.add(scrollTask); }, 120);
    }
    window.addEventListener('resize', remeasure, { passive: true });
    window.addEventListener('load', remeasure);
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(remeasure);
    if ('ResizeObserver' in window) {
      try { new ResizeObserver(remeasure).observe(doc.body); } catch (e) { /* opcional */ }
    }
    api.remeasure = remeasure;
  }

  /* ======================================================================
     Puntero (solo escritorio con mouse y sin movimiento reducido):
     profundidad en el hero, tilt con reflejo, imán en botones
     ====================================================================== */
  var Pointer = { x: -1, y: -1, active: false };

  function initDepth() {
    var hero = doc.querySelector('[data-hero]');
    if (!hero) return;
    var layers = $all('[data-depth-x], [data-depth-y]', hero).map(function (el) {
      return { el: el, kx: num(el.getAttribute('data-depth-x'), 0), ky: num(el.getAttribute('data-depth-y'), 0) };
    });
    if (!layers.length) return;
    var tx = 0, ty = 0, cx = 0, cy = 0, rect = null;
    function task(dt) {
      var k = ease(0.07, dt);
      cx = lerp(cx, tx, k); cy = lerp(cy, ty, k);
      layers.forEach(function (l) {
        var s = st(l.el);
        s.px = cx * l.kx; s.py = cy * l.ky;
        writeTranslate(l.el, s);
      });
      return Math.abs(cx - tx) > 0.0005 || Math.abs(cy - ty) > 0.0005;
    }
    hero.addEventListener('pointerenter', function () { rect = hero.getBoundingClientRect(); }, { passive: true });
    hero.addEventListener('pointermove', function (e) {
      if (!pointerFx() || e.pointerType !== 'mouse') return;
      if (!rect) rect = hero.getBoundingClientRect();
      tx = clamp((e.clientX - rect.left) / rect.width - 0.5, -0.5, 0.5);
      ty = clamp((e.clientY - rect.top) / rect.height - 0.5, -0.5, 0.5);
      Ticker.add(task);
    }, { passive: true });
    hero.addEventListener('pointerleave', function () { tx = 0; ty = 0; rect = null; Ticker.add(task); }, { passive: true });
    window.addEventListener('scroll', function () { rect = null; }, { passive: true });
    api.resetDepth = function () { tx = ty = 0; Ticker.add(task); };
  }

  function pointerFx() { return env.fine && !env.reduce; }

  function glareHost(el) {
    // Si el contenedor no tiene esquinas redondeadas pero su primer hijo sí (marco en arco), el reflejo va dentro del hijo
    var r = getComputedStyle(el).borderTopLeftRadius;
    var child = el.firstElementChild;
    if ((r === '0px' || !r) && child && getComputedStyle(child).borderTopLeftRadius !== '0px') return child;
    return el;
  }

  function initTilt() {
    $all('[data-tilt]').forEach(function (el) {
      var max = num(el.getAttribute('data-tilt'), 8) || 8;
      var host = glareHost(el);
      if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
      var glare = doc.createElement('span');
      glare.className = 'm-glare';
      glare.setAttribute('aria-hidden', 'true');
      host.appendChild(glare);
      var s = st(el), trx = 0, try_ = 0, tl = 0, rect = null, hovering = false;
      function task(dt) {
        var k = ease(hovering ? 0.12 : 0.08, dt);
        s.rx = lerp(s.rx, trx, k); s.ry = lerp(s.ry, try_, k); s.lift = lerp(s.lift, tl, k);
        writeTransform(el, s);
        var moving = Math.abs(s.rx - trx) > 0.01 || Math.abs(s.ry - try_) > 0.01 || Math.abs(s.lift - tl) > 0.05;
        if (!moving && !hovering) { s.rx = s.ry = s.lift = 0; writeTransform(el, s); }
        return moving;
      }
      el.addEventListener('pointerenter', function (e) {
        if (!pointerFx() || e.pointerType !== 'mouse') return;
        hovering = true; rect = el.getBoundingClientRect();
        el.style.willChange = 'transform';
        glare.classList.add('is-on');
      }, { passive: true });
      el.addEventListener('pointermove', function (e) {
        if (!hovering) return;
        if (!rect) rect = el.getBoundingClientRect();
        var px = clamp((e.clientX - rect.left) / rect.width, 0, 1);
        var py = clamp((e.clientY - rect.top) / rect.height, 0, 1);
        try_ = (px - 0.5) * 2 * max;
        trx = -(py - 0.5) * 2 * max;
        tl = 4;
        glare.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
        glare.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
        Ticker.add(task);
      }, { passive: true });
      el.addEventListener('pointerleave', function () {
        if (!hovering) return;
        hovering = false; trx = try_ = tl = 0; rect = null;
        glare.classList.remove('is-on');
        el.style.willChange = '';
        Ticker.add(task);
      }, { passive: true });
    });
  }

  function initMagnetic() {
    $all('[data-magnetic]').forEach(function (el) {
      var s = st(el), tx = 0, ty = 0, rect = null, over = false;
      var strength = num(el.getAttribute('data-magnetic'), 0.28) || 0.28;
      function task(dt) {
        var k = ease(over ? 0.18 : 0.1, dt);
        s.mx = lerp(s.mx, tx, k); s.my = lerp(s.my, ty, k);
        writeTransform(el, s);
        var moving = Math.abs(s.mx - tx) > 0.05 || Math.abs(s.my - ty) > 0.05;
        if (!moving && !over) { s.mx = s.my = 0; writeTransform(el, s); }
        return moving;
      }
      el.addEventListener('pointerenter', function (e) {
        if (!pointerFx() || e.pointerType !== 'mouse') return;
        over = true; rect = el.getBoundingClientRect();
      }, { passive: true });
      el.addEventListener('pointermove', function (e) {
        if (!over) return;
        if (!rect) rect = el.getBoundingClientRect();
        tx = clamp((e.clientX - (rect.left + rect.width / 2)) * strength, -12, 12);
        ty = clamp((e.clientY - (rect.top + rect.height / 2)) * strength, -9, 9);
        Ticker.add(task);
      }, { passive: true });
      el.addEventListener('pointerleave', function () {
        over = false; tx = ty = 0; rect = null; Ticker.add(task);
      }, { passive: true });
    });
  }

  /* ======================================================================
     Cursor luxury: la flecha dorada es el cursor nativo (CSS). Aquí: halo de
     luz con retardo (lerp) + estela de destellos dorados (Web Animations API).
     ====================================================================== */
  var Cursor = { on: false };
  function initCursor() {
    var dot = doc.createElement('div');            // se conserva por compatibilidad (oculto en CSS)
    dot.className = 'm-cursor';
    dot.setAttribute('aria-hidden', 'true');
    var ring = doc.createElement('div');
    ring.className = 'm-cursor-ring';
    ring.setAttribute('aria-hidden', 'true');
    ring.innerHTML = '<span class="m-cursor-ring__circle"></span>';
    doc.body.appendChild(ring);
    doc.body.appendChild(dot);

    // Pool fijo de destellos: sin crear nodos mientras se mueve el mouse
    var POOL = 14, sparks = [], si = 0;
    for (var i = 0; i < POOL; i++) {
      var s = doc.createElement('span');
      s.className = 'm-spark' + (i % 4 === 0 ? ' m-spark--star' : '');
      s.setAttribute('aria-hidden', 'true');
      doc.body.appendChild(s);
      sparks.push(s);
    }
    var lastX = -1e4, lastY = -1e4, lastT = 0;
    function emitSpark(x, y, now) {
      var d = Math.hypot(x - lastX, y - lastY);
      if (d < 22 || now - lastT < 34 || !sparks[0].animate) return;
      lastX = x; lastY = y; lastT = now;
      var el = sparks[si]; si = (si + 1) % POOL;
      var jx = (Math.random() - .5) * 10, jy = (Math.random() - .5) * 10;
      var drift = 10 + Math.random() * 14, sc = .55 + Math.random() * .6;
      var x0 = (x + jx).toFixed(1), y0 = (y + jy).toFixed(1);
      el.animate([
        { opacity: .95, transform: 'translate3d(' + x0 + 'px,' + y0 + 'px,0) scale(' + sc + ') rotate(0deg)' },
        { opacity: 0, transform: 'translate3d(' + x0 + 'px,' + (y + jy + drift).toFixed(1) + 'px,0) scale(.1) rotate(90deg)' }
      ], { duration: 650 + Math.random() * 350, easing: 'cubic-bezier(.16,1,.3,1)' });
    }

    var tx = -100, ty = -100, rx = -100, ry = -100, seen = false;
    var HOVER = 'a, button, summary, label, select, [role="button"], [data-tilt], [data-magnetic]';
    var TEXT = 'input, textarea, select, [contenteditable="true"]';

    function task(dt) {
      if (!Cursor.on) return false;
      rx = lerp(rx, tx, ease(0.2, dt)); ry = lerp(ry, ty, ease(0.2, dt));
      ring.style.transform = 'translate3d(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px,0)';
      return Math.abs(rx - tx) > 0.1 || Math.abs(ry - ty) > 0.1;
    }
    function enable() { return env.fine && !env.reduce; }
    doc.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || !enable()) return;
      tx = e.clientX; ty = e.clientY;
      if (!seen) { seen = true; rx = tx; ry = ty; }
      if (!Cursor.on) { Cursor.on = true; root.classList.add('has-cursor'); }
      emitSpark(tx, ty, e.timeStamp || Date.now());
      Ticker.add(task);
    }, { passive: true });
    doc.addEventListener('pointerover', function (e) {
      if (!Cursor.on) return;
      var t = e.target && e.target.closest ? e.target : null;
      var isText = !!(t && t.closest(TEXT));
      var isHover = !isText && !!(t && t.closest(HOVER));
      ring.classList.toggle('is-hover', isHover);
      ring.classList.toggle('is-hidden', isText);
    }, { passive: true });
    doc.addEventListener('pointerdown', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') { disable(); return; }
      ring.classList.add('is-down');
    }, { passive: true });
    doc.addEventListener('pointerup', function () { ring.classList.remove('is-down'); }, { passive: true });
    root.addEventListener('mouseleave', function () { disable(); });
    window.addEventListener('blur', function () { disable(); });
    function disable() {
      Cursor.on = false; seen = false;
      root.classList.remove('has-cursor');
    }
    Cursor.disable = disable;
  }

  /* ======================================================================
     Polvo dorado en el hero <canvas data-particles>
     ====================================================================== */
  function initParticles() {
    var canvas = doc.querySelector('canvas[data-particles]');
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var hero = canvas.closest('[data-hero]') || canvas.parentElement;
    var W = 0, H = 0, dpr = 1, absTop = 0, parts = [], visible = true, running = false, t = 0;
    var ptr = { x: -9999, y: -9999, on: false };

    // Sprite de brillo pre-renderizado (mucho más barato que gradientes por partícula)
    var sprite = doc.createElement('canvas');
    sprite.width = sprite.height = 64;
    var sctx = sprite.getContext('2d');
    var g = sctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,246,222,1)');
    g.addColorStop(0.22, 'rgba(243,226,180,.85)');
    g.addColorStop(0.5, 'rgba(213,175,102,.28)');
    g.addColorStop(1, 'rgba(195,162,109,0)');
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, 64, 64);

    function count() { return (!env.fine || env.small()) ? 30 : 78; }
    function spawn(p, anywhere) {
      var bokeh = Math.random() < 0.14;
      p.bokeh = bokeh;
      p.x = Math.random() * W;
      p.y = anywhere ? Math.random() * H : H + 20 + Math.random() * 40;
      p.r = bokeh ? 7 + Math.random() * 14 : 0.7 + Math.random() * 2;
      p.vy = -(bokeh ? 0.05 + Math.random() * 0.09 : 0.1 + Math.random() * 0.32);
      p.vx = (Math.random() - 0.5) * 0.08;
      p.a = bokeh ? 0.05 + Math.random() * 0.09 : 0.35 + Math.random() * 0.55;
      p.ph = Math.random() * Math.PI * 2;
      p.tw = 0.6 + Math.random() * 1.4;
      p.ox = 0; p.oy = 0;
      return p;
    }
    function resize() {
      var r = canvas.getBoundingClientRect();
      W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
      absTop = r.top + (window.pageYOffset || 0);
      dpr = Math.min(window.devicePixelRatio || 1, env.fine ? 2 : 1.5);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = count();
      while (parts.length < n) parts.push(spawn({}, true));
      if (parts.length > n) parts.length = n;
    }
    function task(dt) {
      if (!visible || env.reduce) { running = false; return false; }
      var f = dt / 16.667;
      t += dt;
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      var R = 130, R2 = R * R;
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.y += p.vy * f;
        p.x += (p.vx + Math.sin(t * 0.0004 + p.ph) * 0.07) * f;
        if (ptr.on) {
          var ddx = p.x + p.ox - ptr.x, ddy = p.y + p.oy - ptr.y, d2 = ddx * ddx + ddy * ddy;
          if (d2 < R2 && d2 > 0.01) {
            var d = Math.sqrt(d2), push = (1 - d / R) * 2.2 * f;
            p.ox += (ddx / d) * push; p.oy += (ddy / d) * push;
          }
        }
        p.ox *= Math.pow(0.94, f); p.oy *= Math.pow(0.94, f);
        if (p.y < -40 || p.x < -40 || p.x > W + 40) spawn(p, false);
        var tw = 0.55 + 0.45 * Math.sin(t * 0.0018 * p.tw + p.ph);
        var size = p.bokeh ? p.r * 2.4 : p.r * 5;
        ctx.globalAlpha = p.a * tw;
        ctx.drawImage(sprite, p.x + p.ox - size / 2, p.y + p.oy - size / 2, size, size);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      return true;
    }
    function start() {
      if (running || env.reduce || !visible) return;
      running = true;
      Ticker.add(task);
    }
    function stop() { running = false; ctx.clearRect(0, 0, W, H); }

    resize();
    if (HAS_IO) {
      new IntersectionObserver(function (es) {
        visible = es[es.length - 1].isIntersecting;
        if (visible) start();
      }, { threshold: 0 }).observe(canvas);
    }
    doc.addEventListener('visibilitychange', function () { if (!doc.hidden) { running = false; start(); } });
    var rT = 0;
    window.addEventListener('resize', function () {
      clearTimeout(rT); rT = setTimeout(resize, 150);
    }, { passive: true });
    if (hero) {
      hero.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse' || !pointerFx()) return;
        ptr.on = true;
        ptr.x = e.clientX - canvas.getBoundingClientRect().left;
        ptr.y = e.clientY - (absTop - (window.pageYOffset || 0));
      }, { passive: true });
      hero.addEventListener('pointerleave', function () { ptr.on = false; }, { passive: true });
    }
    start();
    api.particles = { start: start, stop: stop, resize: resize };
  }

  /* ======================================================================
     Onda dorada al hacer clic en botones
     ====================================================================== */
  function initRipple() {
    doc.addEventListener('pointerdown', function (e) {
      if (env.reduce || (e.button && e.button !== 0)) return;
      var btn = e.target && e.target.closest ? e.target.closest('.btn') : null;
      if (!btn) return;
      var r = btn.getBoundingClientRect();
      var size = Math.max(r.width, r.height) * 2.2;
      var s = doc.createElement('span');
      s.className = 'm-ripple';
      s.setAttribute('aria-hidden', 'true');
      s.style.width = s.style.height = size + 'px';
      s.style.left = (e.clientX - r.left - size / 2) + 'px';
      s.style.top = (e.clientY - r.top - size / 2) + 'px';
      btn.appendChild(s);
      var kill = function () { if (s.parentNode) s.parentNode.removeChild(s); };
      s.addEventListener('animationend', kill);
      setTimeout(kill, 1200);
    }, { passive: true });
  }

  /* ======================================================================
     Cambios de preferencia en vivo
     ====================================================================== */
  function applyReduce() {
    env.reduce = !!mReduce.matches;
    root.classList.toggle('m-reduced', env.reduce);
    if (env.reduce) {
      revealEverythingNow();
      if (Cursor.disable) Cursor.disable();
      if (api.particles) api.particles.stop();
      if (api.resetDepth) api.resetDepth();
      Scroll.items.forEach(function (it) { var s = st(it.el); s.sy = 0; writeTranslate(it.el, s); });
      Scroll.marquees.forEach(function (m) { m.anims.forEach(function (a) { a.playbackRate = 1; }); });
      if (api.skipIntro) api.skipIntro();
    } else {
      if (api.particles) api.particles.start();
      if (Scroll.task) Ticker.add(Scroll.task);
    }
  }

  /* ======================================================================
     Arranque
     ====================================================================== */
  ready(function () {
    if (env.reduce) root.classList.add('m-reduced');
    safe('preloader', runPreloader);
    safe('reveals', initReveals);
    safe('scroll', initScroll);
    safe('depth', initDepth);
    safe('tilt', initTilt);
    safe('magnetic', initMagnetic);
    safe('cursor', initCursor);
    safe('particles', initParticles);
    safe('ripple', initRipple);
    onMq(mReduce, function () { safe('reduce-change', applyReduce); });
    onMq(mFine, function () {
      env.fine = !!mFine.matches;
      if (!env.fine && Cursor.disable) Cursor.disable();
    });
    api.ok = true;
    clearTimeout(watchdog);
    // Si la precarga no llegó a montarse, nunca bloquear los revelados
    if (!doc.querySelector('.m-preloader')) {
      root.classList.remove('m-intro', 'm-intro-live');
      releaseIntro();
    }
  });
})();
