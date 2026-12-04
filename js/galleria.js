/* Galleria dei pezzi: un clic sulla foto apre un modale con tutte le foto dello stesso gioiello.
   Il gioiello è dato da data-pezzo; se manca, da nome + descrizione. */
(function () {
  var pieces = [].slice.call(document.querySelectorAll('li.piece'));
  if (!pieces.length || !window.HTMLDialogElement) return;

  var T = {
    it: ['Chiudi', 'Foto precedente', 'Foto successiva', 'Ingrandisci'],
    en: ['Close', 'Previous photo', 'Next photo', 'Enlarge'],
    de: ['Schließen', 'Vorheriges Foto', 'Nächstes Foto', 'Vergrößern']
  }[document.documentElement.lang.slice(0, 2)] || ['Close', 'Previous', 'Next', 'Enlarge'];

  function text(li, sel) { var e = li.querySelector(sel); return e ? e.textContent.trim() : ''; }
  function key(li) { return li.getAttribute('data-pezzo') || text(li, '.piece__name') + '|' + text(li, '.piece__spec'); }
  function largest(img) {
    var set = (img.getAttribute('srcset') || '').split(',').pop().trim().split(' ')[0];
    return set || img.getAttribute('src');
  }
  function el(tag, cls, parent) {
    var e = document.createElement(tag);
    e.className = cls;
    if (parent) parent.appendChild(e);
    return e;
  }
  function button(cls, label, sign, parent, onClick) {
    var b = el('button', cls, parent);
    b.type = 'button';
    b.setAttribute('aria-label', label);
    b.textContent = sign;
    b.addEventListener('click', onClick);
    return b;
  }

  var dialog = el('dialog', 'galleria', document.body);
  var bar = el('div', 'galleria__progress', dialog);       // 7 s (vedi galleria.css), poi foto successiva
  var track = el('div', 'galleria__track', dialog);
  var caption = el('p', 'galleria__caption', dialog);
  var count = el('p', 'galleria__count', dialog);
  button('galleria__close', T[0], '×', dialog, function () { dialog.close(); });
  var prev = button('galleria__prev', T[1], '‹', dialog, function () { go(current() - 1); });
  var next = button('galleria__next', T[2], '›', dialog, function () { go(current() + 1); });

  function current() { return Math.round(track.scrollLeft / (track.clientWidth || 1)); }
  function go(i, instant) {
    var n = track.children.length;
    track.scrollTo({ left: ((i + n) % n) * track.clientWidth, behavior: instant ? 'instant' : 'smooth' });
  }
  var shown = -1;
  function restart() {
    bar.classList.remove('is-running');
    void bar.offsetWidth;                                   // fa ripartire l'animazione da zero
    if (!bar.hidden) bar.classList.add('is-running');
  }
  function update() {
    var i = current();
    count.textContent = (i + 1) + ' / ' + track.children.length;
    if (i !== shown) { shown = i; restart(); }              // cambio foto, manuale o automatico
  }
  bar.addEventListener('animationend', function () { go(current() + 1); });

  function open(li) {
    var k = key(li), clicked = largest(li.querySelector('img')), seen = {}, start = 0;
    track.textContent = '';
    pieces.forEach(function (p) {
      var img = p.querySelector('img');
      if (!img || key(p) !== k) return;
      var src = largest(img);
      if (seen[src]) return;
      seen[src] = true;
      if (src === clicked) start = track.children.length;
      var big = el('img', 'galleria__img', el('div', 'galleria__slide', track));
      big.src = src;
      big.alt = img.alt;
      big.loading = 'lazy';
    });
    caption.textContent = text(li, '.piece__name') + ' · ' + text(li, '.piece__spec');
    var single = track.children.length < 2;
    prev.hidden = next.hidden = count.hidden = bar.hidden = single;
    dialog.showModal();
    document.documentElement.style.overflow = 'hidden';
    go(start, true);
    shown = -1;
    update();
  }

  track.addEventListener('scroll', update, { passive: true });
  dialog.addEventListener('close', function () { document.documentElement.style.overflow = ''; });
  dialog.addEventListener('click', function (e) {          // clic sullo sfondo attorno alla foto
    if (e.target.className === 'galleria__slide') dialog.close();
  });
  dialog.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(current() - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); go(current() + 1); }
  });

  pieces.forEach(function (li) {
    var frame = li.querySelector('.frame');
    if (!frame || !frame.querySelector('img') || li.querySelector('a')) return;
    frame.setAttribute('role', 'button');
    frame.setAttribute('tabindex', '0');
    frame.setAttribute('aria-label', T[3] + ': ' + text(li, '.piece__name'));
    frame.style.cursor = 'zoom-in';
    frame.addEventListener('click', function () { open(li); });
    frame.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(li); }
    });
  });
})();
