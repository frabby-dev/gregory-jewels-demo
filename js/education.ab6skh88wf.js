/* Pagina Education: il calendario di Google si carica solo quando la persona lo chiede (è un contenuto di terzi, con i suoi cookie).
   Si accetta solo un indirizzo di Google Calendar. */
(function () {
  var box = document.querySelector('[data-calendar]');
  if (!box) return;
  var button = box.querySelector('[data-calendar-load]');
  var frame = box.querySelector('iframe');
  if (!button || !frame) return;
  button.addEventListener('click', function () {
    var src = button.getAttribute('data-src') || '';
    if (src.indexOf('https://calendar.google.com/') !== 0) return;
    frame.src = src;
    frame.hidden = false;
    button.hidden = true;
  });
})();
