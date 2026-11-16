/* Modulo «Richiedi un preventivo» (pagina Atelier): validazione nei campi in italiano/inglese/tedesco (i testi arrivano da data-* del form,
   modificabili nell'admin), riepilogo errori con il focus, poi invio al server.
   reCAPTCHA v3: lo script di Google viene caricato dal banner cookie solo dopo il consenso (<script type="text/plain" data-consent="recaptcha">).
   Senza consenso il modulo non parte e spiega perché. Senza chiave (solo sviluppo) il modulo parte direttamente.
   Senza JavaScript il modulo parte lo stesso, ma il server lo rifiuta se reCAPTCHA è attivo. */
(function () {
  var form = document.querySelector('form[data-quote]');
  if (!form) return;
  form.noValidate = true;

  var d = form.dataset;
  var summary = form.querySelector('[data-summary]');
  var list = form.querySelector('[data-summary-list]');
  var status = form.querySelector('[data-status]');
  var button = form.querySelector('button[type="submit"]');

  function message(el) {
    var v = el.validity;
    if (v.valueMissing) {
      if (el.type === 'checkbox') return d.msgPrivacy;
      if (el.type === 'email') return d.msgEmail;
      if (el.tagName === 'SELECT') return d.msgSelect;
      return d.msgRequired;
    }
    if (v.typeMismatch) return d.msgEmailBad;
    if (v.tooShort) return (d.msgShort || '').replace('{n}', el.minLength);
    return d.msgRequired;
  }
  function label(el) {
    var l = form.querySelector('label[for="' + el.id + '"]');
    return l ? l.textContent.trim() : (el.name || '');
  }
  function show(el) {
    var err = document.getElementById(el.id + '-err');
    var bad = !el.checkValidity();
    el.setAttribute('aria-invalid', bad ? 'true' : 'false');
    if (!err) return bad;
    err.hidden = !bad;
    err.textContent = bad ? message(el) : '';
    return bad;
  }

  var fields = Array.prototype.slice.call(form.querySelectorAll('input:not([type="hidden"]):not([tabindex="-1"]), select, textarea'));
  fields.forEach(function (el) {
    el.addEventListener('blur', function () { if (el.value || el.getAttribute('aria-invalid')) show(el); });
    el.addEventListener('input', function () { if (el.getAttribute('aria-invalid') === 'true') show(el); });
    el.addEventListener('change', function () { if (el.getAttribute('aria-invalid') === 'true') show(el); });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    status.textContent = '';
    var bad = fields.filter(show);
    if (bad.length) {
      list.textContent = '';
      bad.forEach(function (el) {
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.href = '#' + el.id;
        a.textContent = label(el) + ': ' + message(el);
        a.addEventListener('click', function (ev) { ev.preventDefault(); el.focus(); });
        li.appendChild(a);
        list.appendChild(li);
      });
      summary.hidden = false;
      summary.focus();
      return;
    }
    summary.hidden = true;

    var key = d.siteKey;
    if (!key) { form.submit(); return; }                       // sviluppo, senza chiavi

    if (!window.grecaptcha || !window.grecaptcha.ready) {      // niente consenso ai cookie: lo script di Google non è stato caricato
      status.textContent = d.msgConsent;
      return;
    }
    button.disabled = true;
    status.textContent = d.msgSending;
    window.grecaptcha.ready(function () {
      window.grecaptcha.execute(key, { action: 'quote' }).then(function (token) {
        form.elements['Token'].value = token;
        form.submit();
      }, function () {
        button.disabled = false;
        status.textContent = d.msgConsent;
      });
    });
  });
})();
