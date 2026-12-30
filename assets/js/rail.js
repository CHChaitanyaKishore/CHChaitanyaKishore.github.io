// Broad Gauge: the shed's train picker and the horn. The first train is in the page itself, so nothing is lost without this.
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var img = $('#engine-img'), buttons = [].slice.call(document.querySelectorAll('.picks button')), want = '';
  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      var name = b.textContent.trim(), src = '../assets/img/bg/t' + b.dataset.n + '.jpg', pic = new Image();
      buttons.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      $('#engine-name').textContent = name; $('#engine-group').textContent = b.dataset.group;
      $('#engine-note').textContent = b.dataset.note; $('#engine-pulls').textContent = b.dataset.pulls;
      want = src; img.classList.add('swap');
      pic.onload = pic.onerror = function () { if (want !== src) return; img.src = src; img.alt = name + ', seen from the front'; img.classList.remove('swap'); };   // (a slow picture never replaces a later choice)
      pic.src = src;
      var r = img.getBoundingClientRect(); if (r.bottom < 120 || r.top > innerHeight) img.scrollIntoView({ block: 'center' });
    });
  });
  var horn = $('.horn'), sound = null;
  if (horn) horn.addEventListener('click', function () { if (!sound) sound = new Audio('../assets/sound/train_horn.mp3'); sound.currentTime = 0; sound.volume = 0.6; var p = sound.play(); if (p && p.catch) p.catch(function () {}); });
  // the opening film rests for "reduce motion" and while it is off the screen
  var film = $('.railhero video');
  if (film) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { film.removeAttribute('autoplay'); film.pause(); }
    else if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { if (e[0].isIntersecting) { var p = film.play(); if (p && p.catch) p.catch(function () {}); } else film.pause(); }).observe(film);
  }
})();
