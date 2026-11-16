/* Gestione consenso cookie.
   I testi del banner arrivano da <div id="cc-config" data-*> (modificabili nell'admin, chiavi cookie.*);
   se manca restano quelli qui sotto.
   Per aggiungere uno script di tracciamento (es. analytics) NON inserirlo normalmente, ma cosi':
   <script type="text/plain" data-consent="analytics" src="..."></script>
   Viene eseguito solo dopo l'accettazione esplicita. */
(function () {
  var KEY = 'gj-cookie-consent';
  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  function activate() {
    document.querySelectorAll('script[type="text/plain"][data-consent]').forEach(function (old) {
      var s = document.createElement('script');
      for (var i = 0; i < old.attributes.length; i++) {
        var a = old.attributes[i];
        if (a.name !== 'type') s.setAttribute(a.name, a.value);
      }
      s.text = old.text;
      old.parentNode.replaceChild(s, old);
    });
  }

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  var banner;
  function build() {
    var c = (document.getElementById('cc-config') || {}).dataset || {};
    var text = c.text || 'Questo sito utilizza solo cookie tecnici necessari. Eventuali strumenti di analisi o marketing vengono attivati solo con il tuo consenso. Maggiori informazioni nella {cookie} e nella {privacy}.';
    var html = esc(text)
      .replace('{cookie}', '<a href="' + esc(c.cookieHref || '/it/cookie') + '">' + esc(c.cookie || 'Cookie Policy') + '</a>')
      .replace('{privacy}', '<a href="' + esc(c.privacyHref || '/it/privacy') + '">' + esc(c.privacy || 'Privacy Policy') + '</a>');
    banner = document.createElement('div');
    banner.className = 'cc';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-label', c.label || 'Preferenze cookie');
    banner.hidden = true;
    banner.innerHTML =
      '<p>' + html + '</p>' +
      '<div class="cc-actions"><button type="button" data-cc="accept">' + esc(c.accept || 'Accetta tutti') + '</button>' +
      '<button type="button" data-cc="reject">' + esc(c.reject || 'Solo necessari') + '</button></div>';
    banner.addEventListener('click', function (e) {
      var v = e.target.getAttribute && e.target.getAttribute('data-cc');
      if (!v) return;
      set(v === 'accept' ? 'granted' : 'denied');
      banner.hidden = true;
      if (v === 'accept') activate();
    });
    document.body.appendChild(banner);
  }

  function show() { if (!banner) build(); banner.hidden = false; var b = banner.querySelector('button'); if (b) b.focus(); }

  document.addEventListener('DOMContentLoaded', function () {
    var c = get();
    if (c === 'granted') activate();
    else if (c !== 'denied') show();
    document.querySelectorAll('[data-cc-open]').forEach(function (el) {
      el.addEventListener('click', show);
    });
  });
})();
