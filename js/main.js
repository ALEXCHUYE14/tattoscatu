/* Tattoo Catu — interacciones del sitio.
   Todo el contenido vive en el HTML (mejor para SEO); este script sólo añade
   comportamiento. No usa innerHTML ni datos externos. */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  root.classList.add('js');

  var $ = function (sel, ctx) { return (ctx || doc).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); };

  /* Año del footer */
  var yr = $('#yr');
  if (yr) yr.textContent = String(new Date().getFullYear());

  /* Header con fondo al hacer scroll */
  var header = $('#site-header');
  if (header) {
    var onScroll = function () { header.classList.toggle('scrolled', window.scrollY > 30); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* Menú móvil */
  var burger = $('#burger');
  var menu = $('#menu');
  if (burger && menu) {
    var setMenu = function (open) {
      menu.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    };
    burger.addEventListener('click', function () {
      setMenu(burger.getAttribute('aria-expanded') !== 'true');
    });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); burger.focus(); }
    });
    window.addEventListener('resize', function () { if (window.innerWidth > 860) setMenu(false); }, { passive: true });
  }

  /* Carrusel de diseños */
  var rail = $('#rail');
  var prev = $('#rail-prev');
  var next = $('#rail-next');
  if (rail && prev && next) {
    var step = function () {
      var first = rail.firstElementChild;
      return first ? first.getBoundingClientRect().width + 18 : 300;
    };
    next.addEventListener('click', function () { rail.scrollBy({ left: step(), behavior: 'smooth' }); });
    prev.addEventListener('click', function () { rail.scrollBy({ left: -step(), behavior: 'smooth' }); });
  }

  /* Lightbox con <dialog> nativo (foco, Escape y capa superior gestionados por el navegador) */
  var lb = $('#lightbox');
  var lbImg = $('#lb-img');
  var lbCap = $('#lb-cap');
  var lbPrev = $('#lb-prev');
  var lbNext = $('#lb-next');
  var SAFE_SRC = /^img\/[a-z0-9-]+\.(?:jpe?g|png|webp)$/i; // sólo imágenes propias
  var group = [];
  var index = 0;
  var opener = null;

  var show = function (i) {
    var btn = group[i];
    if (!btn) return;
    var src = btn.getAttribute('data-full') || '';
    if (!SAFE_SRC.test(src)) return;
    index = i;
    lbImg.src = src;
    lbImg.alt = btn.getAttribute('data-caption') || '';
    lbCap.textContent = btn.getAttribute('data-caption') || '';
    var multi = group.length > 1;
    lbPrev.hidden = !multi;
    lbNext.hidden = !multi;
  };

  var canDialog = lb && typeof lb.showModal === 'function';

  if (canDialog) {
    $$('[data-full]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var name = btn.getAttribute('data-group') || '';
        group = $$('[data-full]').filter(function (b) { return (b.getAttribute('data-group') || '') === name; });
        opener = btn;
        show(group.indexOf(btn));
        if (!lb.open) {
          lb.showModal();
          doc.body.classList.add('lock');
        }
      });
    });

    var move = function (d) { if (group.length) show((index + d + group.length) % group.length); };
    lbPrev.addEventListener('click', function () { move(-1); });
    lbNext.addEventListener('click', function () { move(1); });
    $('#lb-close').addEventListener('click', function () { lb.close(); });

    lb.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') move(-1);
      else if (e.key === 'ArrowRight') move(1);
    });
    // Clic en el fondo (fuera de la figura y botones) cierra
    lb.addEventListener('click', function (e) { if (e.target === lb) lb.close(); });
    lb.addEventListener('close', function () {
      doc.body.classList.remove('lock');
      lbImg.removeAttribute('src');
      if (opener && typeof opener.focus === 'function') opener.focus();
      opener = null;
    });
  } else {
    // Navegadores sin <dialog>: abrir la imagen directamente
    $$('[data-full]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var src = btn.getAttribute('data-full') || '';
        if (SAFE_SRC.test(src)) window.open(src, '_blank', 'noopener');
      });
    });
  }

  /* Cotizador: arma el mensaje y abre WhatsApp. No se envía nada a ningún servidor. */
  var form = $('#quote-form');
  if (form) {
    var WA_NUMBER = '51917619338';
    var errBox = $('#q-error');
    var idea = $('#q-idea');
    var count = $('#q-count');
    // Limpia caracteres de control y espacios repetidos; recorta al máximo permitido
    var clean = function (v, max) {
      return String(v || '').replace(/[\u0000-\u001F\u007F]+/g, ' ').replace(/\s{2,}/g, ' ').trim().slice(0, max);
    };
    if (idea && count) {
      var upd = function () { count.textContent = idea.value.length + ' / ' + idea.maxLength; };
      idea.addEventListener('input', upd);
      upd();
    }
    var required = ['q-estilo', 'q-zona', 'q-tamano'];
    required.forEach(function (fid) {
      var el = doc.getElementById(fid);
      if (el) el.addEventListener('change', function () { el.removeAttribute('aria-invalid'); });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var missing = [];
      required.forEach(function (fid) {
        var el = doc.getElementById(fid);
        if (!el || !el.value) { missing.push(el); if (el) el.setAttribute('aria-invalid', 'true'); }
      });
      if (missing.length) {
        errBox.textContent = 'Elige el estilo, la zona y el tamaño para continuar.';
        errBox.hidden = false;
        if (missing[0]) missing[0].focus();
        return;
      }
      errBox.hidden = true;

      var data = new FormData(form);
      var nombre = clean(data.get('nombre'), 60);
      var texto = clean(data.get('idea'), 400);
      var lines = ['Hola Tattoo Catu' + (nombre ? ', soy ' + nombre : '') + '. Quiero cotizar un tatuaje:'];
      lines.push('• Estilo: ' + clean(data.get('estilo'), 60));
      lines.push('• Zona: ' + clean(data.get('zona'), 60));
      lines.push('• Tamaño: ' + clean(data.get('tamano'), 60));
      lines.push('• Tinta: ' + clean(data.get('tinta') || 'Negro', 30));
      if (texto) lines.push('• Idea: ' + texto);
      if (data.get('referencia')) lines.push('Les envío una foto de referencia.');

      var url = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(lines.join('\n'));
      // Con 'noopener' window.open devuelve null aunque abra: por eso se corta opener a mano
      var win = window.open(url, '_blank');
      if (win) { try { win.opener = null; } catch (err) { /* sin acceso: ignorar */ } }
      else window.location.href = url; // el navegador bloqueó la ventana nueva
    });
  }

  /* Mapa: se inserta el iframe de Google Maps sólo cuando el usuario lo pide */
  var mapBtn = $('#map-load');
  var mapBox = $('#map');
  if (mapBtn && mapBox) {
    mapBtn.addEventListener('click', function () {
      var frame = doc.createElement('iframe');
      frame.src = 'https://www.google.com/maps?q=' +
        encodeURIComponent('Av. Arequipa con Libertad, Catacaos, Piura, Perú') + '&z=17&output=embed';
      frame.title = 'Mapa de Tattoo Catu en Catacaos, Piura';
      frame.loading = 'lazy';
      frame.referrerPolicy = 'no-referrer-when-downgrade';
      frame.setAttribute('allowfullscreen', '');
      mapBox.replaceChildren ? mapBox.replaceChildren(frame) : (mapBox.textContent = '', mapBox.appendChild(frame));
      frame.focus();
    });
  }

  /* Animaciones de entrada */
  var items = $$('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (x) {
        if (x.isIntersecting) { x.target.classList.add('on'); io.unobserve(x.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('on'); });
  }
})();
