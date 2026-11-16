/* Hero della home (vedi Views/Shared/_HeroScrub.cshtml).
   Desktop (schermo largo + mouse, movimento ammesso): il video segue lo scroll. La sezione è alta 300svh e la scena resta fissa (sticky);
     lo scroll 0..1 diventa un secondo del video con la mappa MAP qui sotto (non lineare: più scroll dove compaiono i gioielli).
     Il video ha un keyframe ogni 2 frame (hero-desktop-v2.mp4), così si può andare avanti e indietro senza scatti.
   Telefono e tablet: nessun video, solo l'immagine (poster verticale 4:5 sotto i 1024 px).
   Movimento ridotto, Risparmio dati, rete lenta, errore o nessun JavaScript: resta l'inquadratura finale ferma.
   Nessuna libreria, nessun intercetto della rotella: lo scroll resta quello del browser. */
(function () {
  var hero = document.querySelector('[data-hero-scrub]');
  if (!hero) return;
  var root = document.documentElement;
  var video = hero.querySelector('video');
  var conn = navigator.connection || {};
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var slow = conn.saveData || /(^|-)2g$/.test(conn.effectiveType || '');
  if (!video || reduce || slow) return;

  var DESKTOP = hero.getAttribute('data-video-desktop');

  // Scroll (0..1) -> secondo del file. Il file parte da 0,5 s dell'originale: 2,0 = bracciale intero, 3,0 = anello che compare,
  // 4,5 = anello e bracciale in posa, 5,9 = arriva il bracciale tennis, 7,8 = composizione finale.
  var MAP = [[0, 2.0], [0.12, 2.5], [0.32, 3.0], [0.48, 4.5], [0.68, 5.9], [0.92, 7.8], [1, 7.8]];
  var START = MAP[0][1];

  if (root.classList.contains('hero-scrub-on')) scrub();      // altrimenti resta l'immagine

  /* ---------------------------------------------------------------- desktop: il video segue lo scroll */
  function scrub() {
    var top = 0, range = 1, ready = false, introDone = false, cur = START, target = START, last = -1, raf = 0, give;

    function measure() {
      var r = hero.getBoundingClientRect();
      top = r.top + window.scrollY;
      range = Math.max(1, hero.offsetHeight - window.innerHeight);
    }
    function progress() { return Math.min(1, Math.max(0, (window.scrollY - top) / range)); }
    function toTime(p) {
      for (var i = 1; i < MAP.length; i++) {
        if (p <= MAP[i][0]) {
          var a = MAP[i - 1], b = MAP[i];
          return a[1] + (b[1] - a[1]) * ((p - a[0]) / ((b[0] - a[0]) || 1));
        }
      }
      return MAP[MAP.length - 1][1];
    }
    function fail() {                                           // niente scroll: inquadratura finale ferma e tutto il testo
      clearTimeout(give);
      root.classList.remove('hero-scrub-on');
      hero.classList.remove('is-live');
      hero.style.removeProperty('--p');
      video.removeAttribute('src');
      video.load();
    }
    function live() { hero.classList.add('is-live'); }

    function onScroll() {
      var p = progress();
      hero.style.setProperty('--p', p.toFixed(4));
      hero.classList.toggle('cta-on', p > (hero.classList.contains('cta-on') ? 0.82 : 0.88));
      if (introDone) { target = toTime(p); frame(); }
    }
    function frame() { if (!raf) raf = requestAnimationFrame(step); }
    function step() {
      raf = 0;
      var d = target - cur;
      cur = Math.abs(d) < 0.004 ? target : cur + d * 0.2;
      if (!video.seeking && Math.abs(cur - last) >= 0.02) { video.currentTime = cur; last = cur; }
      if (Math.abs(target - cur) > 0.004 || video.seeking) raf = requestAnimationFrame(step);
      else if (Math.abs(cur - last) > 0.001 && !video.seeking) { video.currentTime = cur; last = cur; }   // fotogramma esatto a scroll fermo
    }

    function endIntro() {
      if (introDone) return;
      introDone = true;
      video.pause();
      cur = video.currentTime;
      target = toTime(progress());
      frame();
    }
    function intro() {                                          // all'apertura il bracciale entra da solo (0,5–2,5 s dell'originale)
      video.currentTime = 0;
      var play = video.play();
      if (play && play.catch) play.catch(function () { introDone = true; video.currentTime = START; last = START; live(); });
      video.addEventListener('playing', live, { once: true });
      (function tick() {
        if (introDone) return;
        if (window.scrollY > 40 || video.currentTime >= START) { endIntro(); return; }
        requestAnimationFrame(tick);
      })();
    }
    function start() {
      if (ready) return;
      ready = true;
      clearTimeout(give);
      measure();
      onScroll();
      if (window.scrollY > 40) {                                // pagina riaperta già scrollata: niente introduzione
        introDone = true;
        cur = target = toTime(progress());
        video.addEventListener('seeked', live, { once: true });
        video.currentTime = cur; last = cur;
      } else {
        intro();
      }
    }
    function buffered() { var b = video.buffered; return b.length ? b.end(b.length - 1) : 0; }
    function check() {
      if (ready) return;
      if (video.readyState >= 4 || (video.duration && buffered() >= video.duration - 0.15)) start();
    }

    measure();
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', function () { measure(); onScroll(); });
    window.addEventListener('load', function () { measure(); onScroll(); });

    video.preload = 'auto';
    video.muted = true;
    video.addEventListener('canplaythrough', check);
    video.addEventListener('progress', check);
    video.addEventListener('loadeddata', check);
    video.addEventListener('error', fail);
    give = setTimeout(function () { if (!ready) fail(); }, 20000);   // rete troppo lenta (il file pesa circa 17 MB): meglio la foto ferma
    video.src = DESKTOP;
  }
})();
