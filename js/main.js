/* ==========================================================================
   Solmont Fragancias — interacción de la landing
   1. Filtro de favoritos (Todos / Para ella / Para él)
   2. Parallax del hero con el cursor (solo escritorio)
   3. Revelado de secciones al hacer scroll
   4. Año del pie de página
   Todo respeta la preferencia del sistema "reducir movimiento".
   ========================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  root.classList.add('js');

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  /* 1. Filtro de favoritos ------------------------------------------------ */
  var filterButtons = document.querySelectorAll('[data-filter]');
  var cards = document.querySelectorAll('.card[data-g]');

  function applyFilter(value) {
    cards.forEach(function (card) {
      card.hidden = !(value === 'todos' || card.getAttribute('data-g') === value);
    });
    filterButtons.forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-filter') === value));
    });
  }

  filterButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyFilter(btn.getAttribute('data-filter'));
    });
  });

  /* 2. Parallax del hero --------------------------------------------------- */
  var hero = document.querySelector('[data-hero]');
  var layers = hero ? hero.querySelectorAll('[data-depth-x]') : [];
  var frame = null;

  function setLayers(mx, my) {
    layers.forEach(function (el) {
      var kx = parseFloat(el.getAttribute('data-depth-x')) || 0;
      var ky = parseFloat(el.getAttribute('data-depth-y')) || 0;
      el.style.transform = 'translate(' + Math.round(mx * kx) + 'px, ' + Math.round(my * ky) + 'px)';
    });
  }

  function onPointerMove(event) {
    if (reduceMotion.matches || !finePointer.matches) return;
    var rect = hero.getBoundingClientRect();
    var mx = (event.clientX - rect.left) / rect.width - 0.5;
    var my = (event.clientY - rect.top) / rect.height - 0.5;
    if (frame) cancelAnimationFrame(frame);
    frame = requestAnimationFrame(function () { setLayers(mx, my); });
  }

  if (hero && layers.length) {
    hero.addEventListener('pointermove', onPointerMove);
    hero.addEventListener('pointerleave', function () { setLayers(0, 0); });
    reduceMotion.addEventListener('change', function () { if (reduceMotion.matches) setLayers(0, 0); });
  }

  /* 3. Revelado al hacer scroll ------------------------------------------- */
  var reveals = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window) || reduceMotion.matches) {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  }

  /* 4. Año del pie --------------------------------------------------------- */
  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
