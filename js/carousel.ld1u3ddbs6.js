/* Caroselli («Le nostre linee» in home): le frecce spostano di una foto; il resto è scorrimento nativo con aggancio.
   Senza JavaScript il carosello resta scorrevole con il dito o con la tastiera (frecce sinistra/destra sul riquadro). */
(function () {
  document.querySelectorAll('[data-carousel]').forEach(function (root) {
    var track = root.querySelector('.carousel__track');
    var prev = root.querySelector('[data-carousel-prev]');
    var next = root.querySelector('[data-carousel-next]');
    if (!track || !prev || !next) return;

    function step(dir) { track.scrollBy({ left: dir * track.clientWidth, behavior: 'smooth' }); }
    function update() {
      var max = track.scrollWidth - track.clientWidth - 2;
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= max;
    }

    prev.addEventListener('click', function () { step(-1); });
    next.addEventListener('click', function () { step(1); });
    track.addEventListener('scroll', update, { passive: true });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    });
    window.addEventListener('resize', update);
    update();
  });
})();
