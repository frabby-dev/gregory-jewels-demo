/* Hero della home (vedi Views/Shared/_HeroScrub.cshtml).
   Desktop (schermo largo + mouse, movimento ammesso): il video segue lo scroll. La sezione è alta 300svh e la scena resta fissa (sticky);
     lo scroll 0..1 diventa un secondo del video con la mappa MAP qui sotto (non lineare: più scroll dove compaiono i gioielli).
     Il video ha un keyframe ogni 2 frame (hero-anelli-v3.mp4), così si può andare avanti e indietro senza scatti.
   Telefono e tablet (sotto i 1024 px): si vede subito l'immagine verticale 4:5; quando la clip verticale (hero-anelli-mobile-v4.mp4, ~1,6 MB)
     è pronta parte da sola una volta, muta, e si ferma sull'ultimo fotogramma, che è la stessa immagine. Se l'autoplay è bloccato
     (es. Risparmio energetico su iPhone) o la rete è lenta resta l'immagine.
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
  var MOBILE = hero.getAttribute('data-video-mobile');

  // Scroll (0..1) -> secondo del file. Il file parte da 10,3 s dell'originale (solo la parte con gli anelli):
  // 1,0 = anello rosa illuminato, 1,7–3,0 = entra l'anello bianco a spirale, 3,7–4,5 = l'anello giallo marquise,
  // 5,3–6,5 = l'anello a goccia, da 7,0 = composizione finale dei quattro anelli (9,0 = inquadratura del poster finale).
  var MAP = [[0, 1.0], [0.14, 1.7], [0.3, 3.0], [0.44, 4.0], [0.56, 5.0], [0.68, 5.6], [0.82, 7.0], [0.94, 9.0], [1, 9.0]];
  var START = MAP[0][1];

  if (root.classList.contains('hero-scrub-on')) scrub();
  else if (MOBILE && matchMedia('(max-width: 63.999rem)').matches) once();   // tablet largo con il touch: resta l'immagine

  /* ---------------------------------------------------------------- telefono e tablet: la clip parte una volta */
  function once() {
    var started = false, give;
    function stop() {                                           // qualcosa è andato storto: resta l'immagine ferma
      clearTimeout(give);
      hero.classList.remove('is-live');
      video.removeAttribute('src');
      video.load();
    }
    function go() {
      if (started) return;
      started = true;
      video.addEventListener('playing', function () { clearTimeout(give); hero.classList.add('is-live'); }, { once: true });
      var play = video.play();
      if (play && play.catch) play.catch(stop);                 // autoplay negato
    }
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.addEventListener('error', stop, { once: true });
    give = setTimeout(stop, 8000);             // rete lenta: meglio non far comparire il video a metà lettura
    video.src = MOBILE;
    go();   // subito: Safari su iPhone non scarica il video finché non si chiede play(), quindi non aspettare canplaythrough
  }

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
    function intro() {                                          // all'apertura l'anello rosa si accende da solo (10,3–11,3 s dell'originale)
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
    give = setTimeout(function () { if (!ready) fail(); }, 20000);   // rete troppo lenta (il file pesa circa 16 MB): meglio la foto ferma
    video.src = DESKTOP;
  }
})();
