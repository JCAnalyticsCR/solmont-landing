/* ==========================================================================
   Solmont Fragancias — interacción esencial de la landing
   Funciona aunque js/motion.js falle o no cargue:
   - Encabezado: clase .is-scrolled al bajar más de 40px
   - Menú móvil: abrir/cerrar, Escape, clic en enlace, cierre al pasar a escritorio
   - Desplazamiento suave a anclas con easing propio (solo con html.motion-ready;
     sin ella el CSS usa scroll-behavior:smooth nativo)
   - Un solo botón de WhatsApp a la vista: html.hero-cta-in-view mientras se ve
     el botón de la portada (el CSS oculta encabezado, flotante y barra)
   - Riel deslizable de favoritos: flechas anterior/siguiente y barra de avance
   - Filtro de favoritos animado (salida, FLIP de reacomodo y entrada escalonada);
     al filtrar, el riel vuelve al inicio
   - Año del pie de página
   - Seguro: si motion.js no confirmó su arranque, quita motion-ready
   ========================================================================== */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  root.classList.add('js');

  function mq(q) { try { return window.matchMedia(q); } catch (e) { return { matches: false }; } }
  function onMq(m, fn) {
    if (m.addEventListener) m.addEventListener('change', fn);
    else if (m.addListener) m.addListener(fn);
  }
  var reduceMotion = mq('(prefers-reduced-motion: reduce)');
  function reduced() { return !!reduceMotion.matches; }
  function all(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
  function safe(name, fn) {
    try { fn(); } catch (err) { if (window.console) console.warn('[Solmont] ' + name + ':', err); }
  }
  var SUPPORTS_TRANSLATE = !!(window.CSS && CSS.supports && CSS.supports('translate', '1px 1px'));

  /* ---------- Encabezado ---------- */
  safe('header', function () {
    var header = doc.querySelector('.site-header');
    if (!header) return;
    var ticking = false;
    function update() {
      ticking = false;
      header.classList.toggle('is-scrolled', (window.pageYOffset || 0) > 40);
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  });

  /* ---------- Menú móvil ---------- */
  var menu = { open: false, close: function () {} };
  safe('menu', function () {
    var toggle = doc.querySelector('.menu-toggle');
    var panel = toggle && doc.getElementById(toggle.getAttribute('aria-controls') || 'mobile-menu');
    if (!toggle || !panel) return;
    var closeTimer = 0;

    function onKey(e) {
      if (e.key === 'Escape' || e.key === 'Esc') { closeMenu(true); }
    }
    function openMenu() {
      clearTimeout(closeTimer);
      panel.classList.remove('is-closing');
      panel.hidden = false;
      toggle.setAttribute('aria-expanded', 'true');
      root.classList.add('menu-open');
      menu.open = true;
      doc.addEventListener('keydown', onKey);
      var first = panel.querySelector('a, button');
      if (first) setTimeout(function () { try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); } }, 60);
    }
    function closeMenu(returnFocus, instant) {
      if (!menu.open) return;
      menu.open = false;
      toggle.setAttribute('aria-expanded', 'false');
      root.classList.remove('menu-open');
      doc.removeEventListener('keydown', onKey);
      if (returnFocus) toggle.focus();
      if (instant || reduced() || !root.classList.contains('motion-ready')) {
        panel.hidden = true;
        return;
      }
      panel.classList.add('is-closing');
      closeTimer = setTimeout(function () {
        panel.hidden = true;
        panel.classList.remove('is-closing');
      }, 430);
    }
    menu.close = closeMenu;

    toggle.addEventListener('click', function () {
      if (menu.open) closeMenu(false); else openMenu();
    });
    panel.addEventListener('click', function (e) {
      var link = e.target.closest ? e.target.closest('a') : null;
      if (link) closeMenu(false);
    });
    // Al pasar a escritorio (el CSS oculta el menú desde 1081px) se restablece todo
    var desktop = mq('(min-width: 1081px)');
    onMq(desktop, function () { if (desktop.matches) closeMenu(false, true); });
  });

  /* ---------- Desplazamiento suave a anclas ---------- */
  safe('anchors', function () {
    var anim = 0;
    function headerOffset() {
      var sp = parseFloat(getComputedStyle(root).scrollPaddingTop);
      if (!isNaN(sp) && sp > 0) return sp;
      var h = doc.querySelector('.site-header');
      return h ? h.offsetHeight + 12 : 0;
    }
    function easeInOutExpo(t) {
      return t === 0 ? 0 : t === 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2;
    }
    function cancel() { if (anim) { cancelAnimationFrame(anim); anim = 0; } }
    ['wheel', 'touchstart', 'keydown'].forEach(function (ev) {
      window.addEventListener(ev, cancel, { passive: true });
    });

    function scrollToTarget(target) {
      var start = window.pageYOffset || 0;
      var end = target.getBoundingClientRect().top + start - headerOffset();
      end = Math.max(0, Math.min(end, root.scrollHeight - window.innerHeight));
      var dist = end - start;
      if (reduced() || Math.abs(dist) < 2) { window.scrollTo(0, end); return; }
      var dur = Math.min(1600, Math.max(700, Math.abs(dist) * 0.45));
      var t0 = 0;
      cancel();
      root.style.scrollBehavior = 'auto';
      function step(now) {
        if (!t0) t0 = now;
        var p = Math.min(1, (now - t0) / dur);
        window.scrollTo(0, start + dist * easeInOutExpo(p));
        if (p < 1) anim = requestAnimationFrame(step);
        else { anim = 0; root.style.scrollBehavior = ''; }
      }
      anim = requestAnimationFrame(step);
    }

    doc.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!a) return;
      var id = a.getAttribute('href').slice(1);
      if (!id) return;
      var target = doc.getElementById(decodeURIComponent(id));
      if (!target) return;
      // Sin motion-ready el navegador ya hace el scroll suave por CSS
      if (!root.classList.contains('motion-ready')) { if (menu.open) menu.close(false, true); return; }
      e.preventDefault();
      if (menu.open) menu.close(false);
      requestAnimationFrame(function () {
        scrollToTarget(target);
        if (history.pushState) history.pushState(null, '', '#' + id);
        // Accesibilidad: lleva el foco al destino sin saltar
        if (!target.hasAttribute('tabindex') && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(target.tagName)) {
          target.setAttribute('tabindex', '-1');
        }
        try { target.focus({ preventScroll: true }); } catch (err) { /* navegadores viejos */ }
      });
    });
  });

  /* ---------- Un solo botón de WhatsApp a la vista ----------
     Mientras el botón de la portada se ve, html.hero-cta-in-view oculta (vía CSS)
     el botón del encabezado, el flotante y la barra del celular. Sin JS o sin
     IntersectionObserver la clase nunca se pone y todo queda visible. */
  safe('hero-cta', function () {
    var cta = doc.querySelector('.hero__cta');
    if (!cta || !('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (entries) {
      var e = entries[entries.length - 1];
      root.classList.toggle('hero-cta-in-view', e.isIntersecting);
    }, { threshold: 0 }).observe(cta);
  });

  /* ---------- Riel de favoritos: flechas y barra de avance ---------- */
  var rails = [];
  function syncRails(reset) {
    rails.forEach(function (r) { if (reset) r.reset(); else r.update(); });
  }
  safe('rail', function () {
    all('[data-rail]').forEach(function (rail) {
      var scope = rail.parentElement || doc;
      var prev = scope.querySelector('[data-rail-prev]');
      var next = scope.querySelector('[data-rail-next]');
      var thumb = scope.querySelector('[data-rail-thumb]');
      var ticking = false;
      function update() {
        ticking = false;
        var sw = rail.scrollWidth, cw = rail.clientWidth, max = Math.max(0, sw - cw), x = rail.scrollLeft;
        if (prev) prev.disabled = x <= 2;
        if (next) next.disabled = x >= max - 2;
        if (thumb) {
          var vis = sw > 0 ? Math.min(1, cw / sw) : 1;
          thumb.style.width = (vis * 100).toFixed(2) + '%';
          thumb.style.left = (sw > 0 ? Math.min(1 - vis, x / sw) * 100 : 0).toFixed(2) + '%';
        }
      }
      function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
      function stepSize() {
        var card = rail.querySelector('.card:not([hidden])');
        var gap = parseFloat(getComputedStyle(rail).columnGap) || 0;
        return card ? card.getBoundingClientRect().width + gap : rail.clientWidth * 0.8;
      }
      function go(dir) {
        rail.scrollBy({ left: dir * stepSize(), behavior: reduced() ? 'auto' : 'smooth' });
      }
      if (prev) prev.addEventListener('click', function () { go(-1); });
      if (next) next.addEventListener('click', function () { go(1); });
      rail.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll, { passive: true });
      window.addEventListener('load', update);
      rails.push({
        update: update,
        reset: function () { rail.scrollLeft = 0; update(); }
      });
      update();
    });
  });

  /* ---------- Filtro de favoritos (animado) ---------- */
  safe('filter', function () {
    var buttons = all('[data-filter]');
    var cards = all('.card[data-g]');
    if (!buttons.length || !cards.length) return;
    var token = 0;
    var timers = [];
    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
    function matches(card, value) { return value === 'todos' || card.getAttribute('data-g') === value; }
    function setTranslate(el, v) {
      if (SUPPORTS_TRANSLATE) el.style.translate = v; else el.style.transform = v ? 'translate(' + v.replace(' ', ',') + ')' : '';
    }
    function cleanup(card) {
      card.classList.remove('is-filter-out', 'is-filter-in', 'is-filter-anim', 'is-flip');
      card.style.removeProperty('--filter-delay');
      setTranslate(card, '');
    }
    function markShown(card) {
      // El filtro hace su propia entrada: el revelado por scroll no debe repetirla
      card.classList.add('is-revealed', 'is-visible', 'is-done');
    }
    function applyInstant(value) {
      cards.forEach(function (card) {
        cleanup(card);
        card.hidden = !matches(card, value);
        if (!card.hidden) markShown(card);
      });
      syncRails(true);
    }

    function applyAnimated(value) {
      var my = ++token;
      timers.forEach(clearTimeout); timers = [];
      cards.forEach(cleanup);
      var leaving = cards.filter(function (c) { return !c.hidden && !matches(c, value); });
      var entering = cards.filter(function (c) { return c.hidden && matches(c, value); });
      var staying = cards.filter(function (c) { return !c.hidden && matches(c, value); });

      leaving.forEach(function (c) { c.classList.add('is-filter-out'); });
      later(function () {
        if (my !== token) return;
        // FLIP: primero (posición actual) …
        var first = staying.map(function (c) { return c.getBoundingClientRect(); });
        leaving.forEach(function (c) { c.hidden = true; c.classList.remove('is-filter-out'); });
        entering.forEach(function (c) { c.classList.add('is-filter-in'); c.hidden = false; markShown(c); });
        syncRails(true); // el riel vuelve al inicio; el FLIP anima el reacomodo
        // … último (nueva posición) e invertir
        staying.forEach(function (c, i) {
          var last = c.getBoundingClientRect();
          var dx = first[i].left - last.left, dy = first[i].top - last.top;
          if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) setTranslate(c, dx + 'px ' + dy + 'px');
        });
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            if (my !== token) return;
            staying.forEach(function (c) { c.classList.add('is-flip'); setTranslate(c, ''); });
            entering.forEach(function (c, i) {
              c.style.setProperty('--filter-delay', (i * 80) + 'ms');
              c.classList.add('is-filter-anim');
              c.classList.remove('is-filter-in');
            });
            later(function () {
              if (my !== token) return;
              cards.forEach(cleanup);
              syncRails(false);
            }, 900 + entering.length * 80);
          });
        });
      }, leaving.length ? 320 : 0);
    }

    function apply(value) {
      buttons.forEach(function (btn) {
        btn.setAttribute('aria-pressed', String(btn.getAttribute('data-filter') === value));
      });
      if (reduced() || !root.classList.contains('motion-ready') || !window.requestAnimationFrame) applyInstant(value);
      else applyAnimated(value);
    }
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () { apply(btn.getAttribute('data-filter')); });
    });
  });

  /* ---------- Año del pie ---------- */
  safe('year', function () {
    var year = doc.getElementById('year');
    if (year) year.textContent = String(new Date().getFullYear());
  });

  /* ---------- Seguro de visibilidad ----------
     Si motion.js no cargó o falló, nada debe quedar invisible. */
  function failsafe() {
    var m = window.SolmontMotion;
    if (m && m.ok) return;
    root.classList.remove('motion-ready', 'm-intro', 'm-intro-live', 'has-cursor');
    all('.reveal').forEach(function (el) { el.classList.add('is-visible'); });
  }
  if (doc.readyState === 'complete') setTimeout(failsafe, 3500);
  else window.addEventListener('load', function () { setTimeout(failsafe, 3500); });
})();
