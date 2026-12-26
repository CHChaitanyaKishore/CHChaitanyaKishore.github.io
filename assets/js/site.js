// Masaala Chai Studios: the site's motion and play. Every piece is an extra: text and links work without it, and
// anything that moves stays still for "reduce motion".
(function () {
  'use strict';
  var html = document.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia && matchMedia('(pointer: fine)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var smooth = function (a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  var store = {
    get: function (k, s) { try { return (s ? sessionStorage : localStorage).getItem(k); } catch (e) { return null; } },
    set: function (k, v, s) { try { (s ? sessionStorage : localStorage).setItem(k, v); } catch (e) { /* private: fine */ } }
  };

  // ---------- sound (off until asked for; loaded only then) ----------
  var Sound = (function () {
    var on = store.get('mcs-sound') === '1', beds = [], started = false, base = (document.body.dataset.root || '') + 'assets/sound/';
    var spec = (document.body.dataset.sound || '').split(',').filter(Boolean).map(function (s) { var p = s.split(':'); return { name: p[0], vol: parseFloat(p[1] || '0.4') }; });
    var fade = function (a, to, ms, done) {
      var from = a.volume, t0 = performance.now();
      (function step(t) { var k = clamp((t - t0) / ms, 0, 1); a.volume = from + (to - from) * k; if (k < 1) requestAnimationFrame(step); else if (done) done(); })(t0);
    };
    var start = function () {
      if (started || !spec.length) return; started = true;
      beds = spec.map(function (s) { var a = new Audio(base + s.name + '.mp3'); a.loop = true; a.volume = 0; a.preload = 'auto'; a._v = s.vol; return a; });
      beds.forEach(function (a) { var p = a.play(); if (p && p.catch) p.catch(function () { started = false; }); fade(a, a._v, 2200); });
    };
    var stop = function () { beds.forEach(function (a) { fade(a, 0, 700, function () { a.pause(); }); }); started = false; beds = []; };
    var sfx = function (name, vol) { if (!on) return; var a = new Audio(base + name + '.mp3'); a.volume = vol || 0.5; var p = a.play(); if (p && p.catch) p.catch(function () {}); };
    var btn = $('.sound-btn');
    var paint = function () { if (btn) { btn.setAttribute('aria-pressed', String(on)); btn.setAttribute('aria-label', on ? 'Sound on: turn it off' : 'Turn the sound on'); } };
    if (btn) btn.addEventListener('click', function () { on = !on; store.set('mcs-sound', on ? '1' : '0'); paint(); on ? start() : stop(); if (on) sfx('click', 0.4); });
    paint();
    if (on) { var first = function () { start(); window.removeEventListener('pointerdown', first); window.removeEventListener('keydown', first); }; window.addEventListener('pointerdown', first); window.addEventListener('keydown', first); }
    document.addEventListener('visibilitychange', function () { beds.forEach(function (a) { if (document.hidden) a.pause(); else if (on) a.play().catch(function () {}); }); });
    return { sfx: sfx, isOn: function () { return on; } };
  })();

  // ---------- the pour between pages ----------
  var veil = $('.veil');
  var resetVeil = function () { html.classList.add('veil-reset'); html.classList.remove('veil-leave', 'veil-cover', 'from-veil'); void html.offsetWidth; html.classList.remove('veil-reset'); };
  if (html.classList.contains('from-veil')) {
    requestAnimationFrame(function () { requestAnimationFrame(function () { html.classList.remove('from-veil'); html.classList.add('veil-leave'); setTimeout(resetVeil, 1100); }); });
  }
  window.addEventListener('pageshow', function (e) { if (e.persisted) resetVeil(); });
  if (veil && !reduce) {
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (a.target && a.target !== '_self') return;
      if (a.hasAttribute('download') || a.dataset.noveil !== undefined) return;
      var url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.protocol.indexOf('http') !== 0) return;
      if (url.pathname === location.pathname && url.hash) return;
      if (/\.(zip|jpg|png|mp3|pdf)$/i.test(url.pathname)) return;
      e.preventDefault();
      store.set('veil', '1', true);
      Sound.sfx('page', 0.35);
      html.classList.add('veil-cover');
      setTimeout(function () { location.href = url.href; }, 720);
    });
  }

  // ---------- ready: the brewing loader on a first visit ----------
  var ready = function () { html.classList.add('ready'); };
  if (html.classList.contains('first')) {
    var t0 = performance.now(), fill = 0, done = false, loaded = false, cup = $('.loader');
    var finish = function () {
      if (done) return; done = true; store.set('brewed', '1', true);
      if (cup) cup.style.setProperty('--fill', 1);
      setTimeout(function () { html.classList.add('brewed'); setTimeout(ready, 250); setTimeout(function () { html.classList.remove('first'); }, 1300); }, 280);
    };
    window.addEventListener('load', function () { loaded = true; });
    setTimeout(finish, 4200);   // (rAF waits while a tab is hidden; never leave the cup up)
    (function tick(t) {
      var el = (t - t0) / 1000, target = loaded ? 1 : Math.min(0.9, el / 2);
      fill += (target - fill) * 0.08; if (cup) cup.style.setProperty('--fill', fill.toFixed(3));
      var pct = $('.loader .pct'); if (pct) pct.textContent = Math.round(fill * 100) + '%';
      if ((loaded && fill > 0.97 && el > 0.9) || el > 3.2) finish(); else requestAnimationFrame(tick);
    })(t0);
  } else {
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () { setTimeout(ready, 60); });
    setTimeout(ready, 900);
  }

  // ---------- header: brews solid once you leave the hero; hides as you read down ----------
  var head = $('.site-head'), lastY = window.scrollY;
  if (head) {
    var onHead = function () {
      var y = window.scrollY; head.classList.toggle('solid', y > 60);
      head.classList.toggle('hide', y > 400 && y > lastY + 4 && !reduce); if (y < lastY - 4) head.classList.remove('hide');
      lastY = y;
    };
    window.addEventListener('scroll', onHead, { passive: true }); onHead();
  }

  // ---------- the time of day: each part of the page brings its own colours ----------
  var TONES = {
    dawn: ['#1b1830', '#f6ebd9', '#f0a46a', '#c9b3c4'], mist: ['#dde1d6', '#1f241d', '#4c6a43', '#5f665a'],
    noon: ['#efe4cb', '#2a1d12', '#b5611d', '#6f5f4b'], stall: ['#caa577', '#22150b', '#8e3b1c', '#4e3826'],
    dusk: ['#6e2b25', '#fbe7d3', '#f2a54a', '#e7b9a0'], night: ['#0b0f21', '#efe6d6', '#f4bb6a', '#8f93ad'],
    rain: ['#0b0f21', '#efe6d6', '#f4bb6a', '#9aa0b8'], study: ['#141018', '#efe6d6', '#e9a35d', '#a99d8f'],
    cinema: ['#050507', '#efe6d6', '#f4bb6a', '#8a8a8a'], paper: ['#e9dcc0', '#2a1d12', '#9b3b1f', '#6f5f4b']
  };
  var setTone = function (name) { var t = TONES[name]; if (!t) return; html.style.setProperty('--bg', t[0]); html.style.setProperty('--ink', t[1]); html.style.setProperty('--accent', t[2]); html.style.setProperty('--soft', t[3]); };
  var toned = $$('[data-tone]');
  if (toned.length && 'IntersectionObserver' in window) {
    setTone(toned[0].dataset.tone);
    var tio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) setTone(e.target.dataset.tone); }); }, { rootMargin: '-48% 0px -48% 0px' });
    toned.forEach(function (s) { tio.observe(s); });
  }

  // ---------- words that rise, pictures that wipe in, lines that draw ----------
  $$('[data-split], .manifesto p').forEach(function (el) {
    var i = 0;
    (function wrap(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var frag = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var w = document.createElement('span'); w.className = 'w'; var inner = document.createElement('span'); inner.textContent = part; w.appendChild(inner); w.style.setProperty('--i', i++); frag.appendChild(w);
          });
          c.parentNode.replaceChild(frag, c);
        } else if (c.nodeType === 1) wrap(c);
      });
    })(el);
  });
  $$('[data-draw]').forEach(function (svg) { $$('path, line, circle', svg).forEach(function (p) { try { p.style.setProperty('--len', Math.ceil(p.getTotalLength())); } catch (e) { /* not a shape */ } }); });
  var watch = $$('[data-reveal], [data-wipe], [data-split], [data-draw], .scrawl');
  if ('IntersectionObserver' in window && !reduce) {
    var rio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target;
        if (el.classList.contains('scrawl')) setTimeout(function () { el.classList.add('gone'); }, 900);
        else el.classList.add('in');
        rio.unobserve(el);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.1 });
    watch.forEach(function (el) { rio.observe(el); });
  } else watch.forEach(function (el) { el.classList.add(el.classList.contains('scrawl') ? 'gone' : 'in'); });

  // ---------- counting up ----------
  var counts = $$('[data-count]');
  if (counts.length && 'IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; cio.unobserve(e.target);
        var el = e.target, to = parseFloat(el.dataset.count), t0 = performance.now(), dur = reduce ? 0 : 1800;
        (function step(t) { var k = dur ? clamp((t - t0) / dur, 0, 1) : 1; var v = to * (1 - Math.pow(1 - k, 4)); el.textContent = Math.round(v); if (k < 1) requestAnimationFrame(step); })(t0);
      });
    }, { threshold: 0.4 });
    counts.forEach(function (c) { cio.observe(c); });
  }

  // ---------- scroll-linked scenes ----------
  var scenes = $$('[data-progress]');
  var manifestoWords = $$('.manifesto .w');
  $$('.manifesto [data-hl]').forEach(function (h) { $$('.w', h).forEach(function (w) { w.classList.add('hl'); }); });
  var film = $('.film');
  var handlers = {
    stove: function (el, p) { var pol = $('.polaroids', el); if (pol) pol.style.setProperty('--fan', smooth(0.04, 0.55, p).toFixed(3)); },
    notebook: function (el, p) { var b = $('.book', el); if (!b) return; b.style.setProperty('--p2', smooth(0, 0.35, p).toFixed(3)); b.style.setProperty('--open', smooth(0.3, 0.72, p).toFixed(3)); },
    manifesto: function (el, p) { var n = manifestoWords.length, k = Math.floor(smooth(0.18, 0.62, p) * (n + 1)); manifestoWords.forEach(function (w, i) { w.classList.toggle('lit', i < k); }); },
    reel: function (el, p) { if (!film) return; var travel = Math.max(0, film.scrollWidth - window.innerWidth + 60); film.style.setProperty('--travel', travel + 'px'); film.style.setProperty('--p2', smooth(0.05, 0.95, p).toFixed(4)); }
  };
  if (scenes.length) {
    if (reduce) { manifestoWords.forEach(function (w) { w.classList.add('lit'); }); var b0 = $('.book'); if (b0) b0.style.setProperty('--open', 1); }
    else {
      var vis = new Set(), sticking = false;
      var measure = function () {
        sticking = false; var vh = window.innerHeight;
        vis.forEach(function (el) {
          var r = el.getBoundingClientRect(), p;
          if (el.dataset.progress === 'pin' || el.dataset.pin !== undefined) p = clamp(-r.top / Math.max(1, r.height - vh), 0, 1);
          else p = clamp((vh - r.top) / (vh + r.height), 0, 1);
          el.style.setProperty('--p', p.toFixed(4));
          var h = handlers[el.dataset.scene]; if (h) h(el, p);
        });
      };
      var req = function () { if (!sticking) { sticking = true; requestAnimationFrame(measure); } };
      var sio = new IntersectionObserver(function (es) { es.forEach(function (e) { e.isIntersecting ? vis.add(e.target) : vis.delete(e.target); }); req(); }, { rootMargin: '20% 0px 20% 0px' });
      scenes.forEach(function (s) { sio.observe(s); });
      window.addEventListener('scroll', req, { passive: true }); window.addEventListener('resize', req);
    }
  }

  // ---------- parallax hills ----------
  var layers = $$('[data-depth]');
  if (layers.length && !reduce) {
    var px = 0, py = 0, tx = 0, ty = 0, tick = false;
    var paint = function () {
      tick = false; tx += (px - tx) * 0.07; ty += (py - ty) * 0.07; var s = window.scrollY;
      layers.forEach(function (el) { var d = parseFloat(el.dataset.depth) || 0; el.style.transform = 'translate3d(' + (tx * d * 34).toFixed(2) + 'px,' + (s * (1 - d) * 0.35 + ty * d * 12).toFixed(2) + 'px,0)'; });
      if (Math.abs(px - tx) > 0.001 || Math.abs(py - ty) > 0.001) request();
    };
    var request = function () { if (!tick) { tick = true; requestAnimationFrame(paint); } };
    window.addEventListener('scroll', request, { passive: true });
    if (fine) window.addEventListener('pointermove', function (e) { px = e.clientX / innerWidth - 0.5; py = e.clientY / innerHeight - 0.5; request(); }, { passive: true });
    request();
  }

  // ---------- the hessian ribbons: they run faster when you scroll ----------
  var ribbons = $$('.ribbon .track');
  if (ribbons.length && !reduce) {
    var vel = 0, lastS = window.scrollY, offs = ribbons.map(function () { return 0; });
    ribbons.forEach(function (t) { t.style.animation = 'none'; });
    window.addEventListener('scroll', function () { var s = window.scrollY; vel = clamp(vel + (s - lastS) * 0.04, -18, 18); lastS = s; }, { passive: true });
    (function run() {
      vel *= 0.92;
      ribbons.forEach(function (t, i) {
        var dir = t.parentNode.classList.contains('rev') ? -1 : 1, half = t.scrollWidth / 2;
        offs[i] -= (0.55 + Math.abs(vel)) * dir; if (offs[i] < -half) offs[i] += half; if (offs[i] > 0) offs[i] -= half;
        t.style.transform = 'translateX(' + offs[i].toFixed(1) + 'px)';
      });
      requestAnimationFrame(run);
    })();
  }

  // ---------- magnetic buttons ----------
  if (fine && !reduce) {
    $$('.btn, .magnet').forEach(function (b) {
      b.addEventListener('pointermove', function (e) { var r = b.getBoundingClientRect(); b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.22).toFixed(1) + 'px,' + ((e.clientY - r.top - r.height / 2) * 0.32).toFixed(1) + 'px)'; });
      b.addEventListener('pointerleave', function () { b.style.transition = 'transform .6s cubic-bezier(.34,1.56,.64,1), color .4s, border-color .4s'; b.style.transform = ''; setTimeout(function () { b.style.transition = ''; }, 600); });
    });
  }

  // ---------- the cursor: a ring that follows, and says what a thing does ----------
  if (fine && !reduce) {
    var ring = document.createElement('div'), dot = document.createElement('div'), lab = document.createElement('span');
    ring.className = 'cursor'; dot.className = 'cursor-dot'; ring.appendChild(lab); document.body.appendChild(ring); document.body.appendChild(dot);
    var mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
    window.addEventListener('pointermove', function (e) { mx = e.clientX; my = e.clientY; ring.classList.add('on'); dot.classList.add('on'); dot.style.transform = 'translate(' + mx + 'px,' + my + 'px)'; }, { passive: true });
    document.addEventListener('pointerleave', function () { ring.classList.remove('on'); dot.classList.remove('on'); });
    (function follow() { rx += (mx - rx) * 0.16; ry += (my - ry) * 0.16; ring.style.transform = 'translate(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px)'; requestAnimationFrame(follow); })();
    document.addEventListener('pointerover', function (e) {
      var t = e.target.closest && e.target.closest('[data-cursor], a, button, [role=button]');
      ring.classList.remove('link', 'label'); lab.textContent = '';
      if (!t) return;
      if (t.dataset.cursor) { ring.classList.add('label'); lab.textContent = t.dataset.cursor; } else ring.classList.add('link');
    });
  }

  // ---------- particles: spice motes at dawn, rain over the village, stars at night ----------
  function particles(canvas, kind) {
    if (!canvas || reduce || !canvas.getContext) return;
    var ctx = canvas.getContext('2d'), w = 0, h = 0, dpr = Math.min(devicePixelRatio || 1, 1.5), items = [], splashes = [], run = false, raf = 0, shoot = null;
    var spawn = function (any) {
      if (kind === 'rain') return { x: Math.random() * (w + 200) - 100, y: any ? Math.random() * h : -30, l: 12 + Math.random() * 18, v: 11 + Math.random() * 8, a: 0.1 + Math.random() * 0.22 };
      if (kind === 'stars') return { x: Math.random() * w, y: Math.random() * h * 0.9, r: Math.random() * 1.4 + 0.3, ph: Math.random() * 6.3, sp: 0.01 + Math.random() * 0.03 };
      return { x: Math.random() * w, y: any ? Math.random() * h : h + 10, r: 0.6 + Math.random() * 2.2, v: 0.12 + Math.random() * 0.45, s: Math.random() * 6.3, a: 0.2 + Math.random() * 0.55, c: Math.random() < 0.7 ? '245,196,120' : '250,238,220' };
    };
    var size = function () {
      var r = canvas.getBoundingClientRect(); w = r.width; h = r.height; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = kind === 'rain' ? Math.round(w / 6) : kind === 'stars' ? Math.round(w * h / 5200) : Math.round(Math.min(80, w / 20));
      items = []; for (var i = 0; i < n; i++) items.push(spawn(true));
    };
    var frame = function () {
      ctx.clearRect(0, 0, w, h);
      if (kind === 'rain') {
        ctx.lineCap = 'round';
        for (var i = 0; i < items.length; i++) {
          var d = items[i]; ctx.strokeStyle = 'rgba(205,218,255,' + d.a + ')'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - d.l * 0.2, d.y + d.l); ctx.stroke();
          d.y += d.v; d.x -= d.v * 0.2;
          if (d.y > h * (0.82 + Math.random() * 0.18)) { if (Math.random() < 0.35) splashes.push({ x: d.x, y: d.y, r: 0, a: 0.4 }); items[i] = spawn(false); }
        }
        for (var s = splashes.length - 1; s >= 0; s--) { var sp = splashes[s]; sp.r += 0.7; sp.a -= 0.025; if (sp.a <= 0) { splashes.splice(s, 1); continue; } ctx.strokeStyle = 'rgba(205,218,255,' + sp.a + ')'; ctx.beginPath(); ctx.ellipse(sp.x, sp.y, sp.r * 2, sp.r * 0.6, 0, 0, Math.PI * 2); ctx.stroke(); }
      } else if (kind === 'stars') {
        for (var j = 0; j < items.length; j++) { var st = items[j]; st.ph += st.sp; ctx.fillStyle = 'rgba(255,244,220,' + (0.35 + Math.sin(st.ph) * 0.35).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2); ctx.fill(); }
        if (!shoot && Math.random() < 0.004) shoot = { x: Math.random() * w * 0.7 + w * 0.2, y: Math.random() * h * 0.3, t: 0 };
        if (shoot) { shoot.t += 1; var k = shoot.t / 45, len = 120; ctx.strokeStyle = 'rgba(255,240,210,' + (1 - k).toFixed(2) + ')'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(shoot.x - shoot.t * 9, shoot.y + shoot.t * 4); ctx.lineTo(shoot.x - shoot.t * 9 + len * 0.9, shoot.y + shoot.t * 4 - len * 0.4); ctx.stroke(); if (k >= 1) shoot = null; }
      } else {
        for (var m = 0; m < items.length; m++) { var o = items[m]; o.s += 0.012; o.y -= o.v; o.x += Math.sin(o.s) * 0.35; var f = Math.min(1, o.y / (h * 0.35)); ctx.fillStyle = 'rgba(' + o.c + ',' + (o.a * f).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fill(); if (o.y < -10) items[m] = spawn(false); }
      }
      if (run) raf = requestAnimationFrame(frame);
    };
    var go = function () { if (!run) { run = true; raf = requestAnimationFrame(frame); } };
    var halt = function () { run = false; cancelAnimationFrame(raf); };
    size(); window.addEventListener('resize', size);
    new IntersectionObserver(function (es) { es[0].isIntersecting && !document.hidden ? go() : halt(); }).observe(canvas);
    document.addEventListener('visibilitychange', function () { document.hidden ? halt() : go(); });
  }
  particles($('canvas.motes'), 'motes'); particles($('canvas.rain'), 'rain'); particles($('canvas.stars'), 'stars');

  // ---------- the lantern: your pointer carries the light through the rain ----------
  var rainy = $('.rainy');
  if (rainy && fine && !reduce) rainy.addEventListener('pointermove', function (e) { var r = rainy.getBoundingClientRect(); rainy.style.setProperty('--lx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%'); rainy.style.setProperty('--ly', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%'); });

  // ---------- the brass instrument: its needle has never pointed north; here it points at you ----------
  var needle = $('.instrument .needle');
  if (needle) {
    var ang = 0, target = 0, idle = 0, lastClick = 0;
    var spin = function () { var d = ((target - ang + 540) % 360) - 180; ang += d * 0.12; needle.style.transform = 'rotate(' + ang.toFixed(2) + 'deg)'; if (Math.abs(d) > 0.2) requestAnimationFrame(spin); };
    var aim = function (x, y) { var r = needle.ownerSVGElement.getBoundingClientRect(); target = Math.atan2(x - (r.left + r.width / 2), -(y - (r.top + r.height / 2))) * 180 / Math.PI; requestAnimationFrame(spin); idle = Date.now(); };
    window.addEventListener('pointermove', function (e) { aim(e.clientX, e.clientY); }, { passive: true });
    window.addEventListener('pointerdown', function (e) { aim(e.clientX, e.clientY); if (Date.now() - lastClick > 400) { Sound.sfx('click', 0.25); lastClick = Date.now(); } }, { passive: true });
    if (!reduce) setInterval(function () { if (Date.now() - idle > 4000) { target += Math.random() * 140 - 70; requestAnimationFrame(spin); } }, 2600);
  }

  // ---------- the trailer: a still until it is clicked ----------
  $$('.video[data-yt]').forEach(function (box) {
    var btn = $('button', box); if (!btn) return;
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      var f = document.createElement('iframe'); f.src = 'https://www.youtube-nocookie.com/embed/' + box.dataset.yt + '?autoplay=1&rel=0';
      f.title = box.dataset.title || 'Trailer'; f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen'; f.allowFullscreen = true;
      box.innerHTML = ''; box.appendChild(f);
    });
  });

  // ---------- lightbox ----------
  var dlg = $('dialog.lightbox');
  if (dlg && typeof dlg.showModal === 'function') {
    var limg = $('img', dlg), lcap = $('p', dlg), group = [], at = 0;
    var show = function (i) { at = (i + group.length) % group.length; var a = group[at]; limg.src = a.dataset.full; limg.alt = ($('img', a) || {}).alt || ''; lcap.textContent = a.dataset.caption || ''; Sound.sfx('page', 0.25); };
    $$('a[data-full]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); group = $$('a[data-full]', a.closest('[data-gallery]') || document); show(group.indexOf(a)); dlg.showModal(); }); });
    $('.close', dlg).addEventListener('click', function () { dlg.close(); });
    $('.prev', dlg).addEventListener('click', function () { show(at - 1); });
    $('.next', dlg).addEventListener('click', function () { show(at + 1); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
  }

  // ---------- tilt with a little light on it ----------
  if (fine && !reduce) {
    $$('[data-tilt]').forEach(function (el) {
      el.addEventListener('pointermove', function (e) { var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; el.style.transform = 'perspective(1000px) rotateY(' + (x * 7).toFixed(2) + 'deg) rotateX(' + (-y * 7).toFixed(2) + 'deg)'; });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }

  // ---------- the recipe: add each ingredient to the pot ----------
  var pot = $('.pot');
  if (pot) {
    var brew = $('.brew', pot), cap = $('.pot-caption'), added = 0;
    var steps = ['#7f9aa8', '#7a4a22', '#875027', '#8d5a2c', '#b98658', '#c49466', '#c99a6c'];
    $$('.ingredients li').forEach(function (li, i) {
      var add = function () {
        if (li.classList.contains('added')) return; li.classList.add('added'); added += 1;
        var d = $('.drop[data-i="' + i + '"]', pot); if (d) { d.classList.remove('go'); void d.getBoundingClientRect(); d.classList.add('go'); }
        setTimeout(function () { var rp = $('.ripple', pot); rp.classList.remove('go'); void rp.getBoundingClientRect(); rp.classList.add('go'); if (brew) brew.setAttribute('fill', steps[Math.min(added, steps.length - 1)]); Sound.sfx('chime', 0.25); }, reduce ? 0 : 720);
        if (cap) cap.textContent = li.dataset.say || '';
        if (added === $$('.ingredients li').length && cap) setTimeout(function () { cap.textContent = 'There. That is how a game gets brewed here.'; }, 1600);
      };
      li.addEventListener('click', add); li.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); add(); } });
    });
    var stir = $('.stir');
    if (stir) stir.addEventListener('click', function () { var sw = $('.swirl', pot); if (!sw || reduce) return; sw.animate([{ transform: 'rotate(0deg)', opacity: 0.9 }, { transform: 'rotate(720deg)', opacity: 0 }], { duration: 1600, easing: 'cubic-bezier(.2,.75,.15,1)' }); });
  }

  // ---------- the kettle: pour a chai ----------
  $$('.pour-stage').forEach(function (stage) {
    var box = stage.closest('.counter'), out = $('.count', box), n = parseInt(store.get('chai-poured') || '0', 10) || 0;
    var say = function () { if (!out) return; out.textContent = n === 0 ? '' : n === 1 ? 'One cup, on the house. The real one helps more.' : n + ' cups poured on this screen. You clearly mean it.'; };
    say();
    stage.addEventListener('click', function () { box.classList.remove('poured'); void box.offsetWidth; box.classList.add('poured'); n += 1; store.set('chai-poured', String(n)); setTimeout(function () { say(); Sound.sfx('chime', 0.35); }, reduce ? 0 : 2400); });
  });

  // ---------- the story: the photographs change as the notes go by ----------
  var beats = $$('.beat'), frames = $$('.story .frame figure');
  if (beats.length && frames.length) {
    var showBeat = function (i) { beats.forEach(function (b, k) { b.classList.toggle('on', k === i); }); frames.forEach(function (f) { f.classList.toggle('on', parseInt(f.dataset.beat, 10) === i); }); };
    showBeat(0);
    if ('IntersectionObserver' in window) {
      var bio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) showBeat(beats.indexOf(e.target)); }); }, { rootMargin: '-45% 0px -45% 0px' });
      beats.forEach(function (b) { bio.observe(b); });
    }
  }

  // ---------- copy buttons, and the address put together here so simple scrapers miss it ----------
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var t = document.getElementById(b.dataset.copy); if (!t) return; var text = t.innerText.trim();
      var done = function () { var o = b.textContent; b.textContent = 'Copied'; b.classList.add('done'); setTimeout(function () { b.textContent = o; b.classList.remove('done'); }, 1600); };
      var fallback = function () { var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) { /* nothing */ } ta.remove(); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
    });
  });
  // (the sale's price goes by itself when the sale ends)
  $$('[data-until]').forEach(function (e) { if (Date.now() > Date.parse(e.dataset.until)) e.textContent = e.dataset.after || ''; });
  $$('[data-email]').forEach(function (a) { var addr = a.dataset.user + '@' + a.dataset.domain; a.href = 'mailto:' + addr; if (!a.dataset.keep) a.textContent = addr; });

  // ---------- the Atlas of Orthea, drawn from the game's own chart ----------
  var host = $('#atlas-map');
  if (host && window.ATLAS) buildAtlas(host, window.ATLAS);
  function buildAtlas(host, A) {
    var NS = 'http://www.w3.org/2000/svg', IMG = host.dataset.img || '../assets/img/';
    var META = {
      greywick: { act: 'Prologue · Act I', title: 'Greywick', text: 'A rain-soaked village where a girl insists her brother was real, and everyone else insists he never was.' },
      under: { act: 'Prologue · Act I', title: 'Under Greywick', text: 'A door that should not exist, a survey station buried for three hundred years, and the machine that still guards it.' },
      varrow: { act: 'Act I · The Road Beneath the Road', title: 'The Varrow Line', text: 'The relays that keep the roads where they belong, and a line that has started to fail.' },
      lowbridge: { act: 'Act II · The City That Cannot Be Lost', title: 'Lowbridge', text: 'The capital that is never late, and the bureau that decides what the maps are allowed to remember.' },
      furnace: { act: 'Act III · The Price of Continuity', title: 'The Furnace', text: 'Deep works beneath the river, where keeping the map whole is paid for in heat.' },
      beyond: { act: 'Act IV · The People Beyond the Map', title: 'Beyond the Map', text: 'Shores, woods and steadings no official chart admits exist, and the people who live there anyway.' },
      pale: { act: 'Act V · The Pale Archive', title: 'The Pale Registry', text: 'Where every erased place is filed away, by people who would rather you did not read it.' },
      origin: { act: 'Act VI · The Origin', title: 'The Origin', text: 'The place from which all maps begin.' }
    };
    var el = function (tag, at, parent) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); if (parent) parent.appendChild(e); return e; };
    var svg = el('svg', { viewBox: '-20 -16 1040 496', role: 'group', 'aria-label': 'The Atlas of Orthea, the chart from the game' });
    var defs = el('defs', {}, svg);
    var pat = el('pattern', { id: 'paperTex', patternUnits: 'userSpaceOnUse', width: 520, height: 520 }, defs);
    el('image', { href: IMG.replace('img/', 'tex/') + 'paper.jpg', width: 520, height: 520 }, pat);
    var rg = el('radialGradient', { id: 'vign', cx: '50%', cy: '45%', r: '75%' }, defs);
    el('stop', { offset: '60%', 'stop-color': '#7a5020', 'stop-opacity': '0' }, rg); el('stop', { offset: '100%', 'stop-color': '#5a3510', 'stop-opacity': '.35' }, rg);
    el('rect', { x: -20, y: -16, width: 1040, height: 496, fill: '#eadbb8' }, svg);
    el('rect', { x: -20, y: -16, width: 1040, height: 496, fill: 'url(#paperTex)', style: 'mix-blend-mode:multiply' }, svg);
    el('rect', { x: -20, y: -16, width: 1040, height: 496, fill: 'url(#vign)' }, svg);
    var rose = el('g', { transform: 'translate(968 150)', opacity: '.6' }, svg);
    el('circle', { r: 26, fill: 'none', stroke: '#6d5136', 'stroke-width': 1 }, rose);
    el('path', { d: 'M0 -34 L6 0 L0 34 L-6 0Z', fill: '#6d5136' }, rose); el('path', { d: 'M-34 0 L0 5 L34 0 L0 -5Z', fill: '#8a6a49' }, rose);
    var nt = el('text', { y: -40, 'text-anchor': 'middle', style: 'font:600 11px var(--sans);fill:#6d5136;letter-spacing:2px' }, rose); nt.textContent = 'N?';
    var P = A.places;
    var curve = function (a, b, bend) { var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y, L = Math.sqrt(dx * dx + dy * dy) || 1; return 'M' + a.x + ' ' + a.y + ' Q' + (mx - dy / L * bend).toFixed(1) + ' ' + (my + dx / L * bend).toFixed(1) + ' ' + b.x + ' ' + b.y; };
    var rG = el('g', { class: 'roads' }, svg), jG = el('g', {}, svg);
    A.roads.forEach(function (r, i) { if (P[r[0]] && P[r[1]]) el('path', { class: 'road', d: curve(P[r[0]], P[r[1]], i % 2 ? 6 : -6) }, rG); });
    A.journeys.forEach(function (r, i) { if (P[r[0]] && P[r[1]]) el('path', { class: 'journey', d: curve(P[r[0]], P[r[1]], i % 2 ? 34 : -34) }, jG); });
    var groups = {};
    Object.keys(A.regions).forEach(function (rid) {
      var R = A.regions[rid], m = META[rid] || {};
      var g = el('g', { class: 'region', 'data-region': rid, tabindex: '0', role: 'button', 'aria-label': (m.title || R.name) + ', ' + (m.act || ''), 'data-cursor': 'Open' }, svg);
      var hit = el('rect', { class: 'hit' }, g);
      var nm = el('text', { class: 'rname', x: R.x, y: R.y + 14 }, g); nm.textContent = R.name;
      Object.keys(P).forEach(function (pid) {
        var p = P[pid]; if (p.region !== rid) return;
        var pg = el('g', { class: 'place', transform: 'translate(' + p.x + ' ' + p.y + ')' }, g);
        el('circle', { r: 5 }, pg); var t = el('text', { 'text-anchor': 'middle', y: p.label === 'above' ? -11 : 21 }, pg); t.textContent = p.name;
      });
      groups[rid] = { g: g, hit: hit };
    });
    host.appendChild(svg);
    $$('.road', svg).forEach(function (p) { p.style.setProperty('--len', Math.ceil(p.getTotalLength())); });
    $$('.place', svg).forEach(function (pg) { var t = $('text', pg), b = t.getBBox(), y = b.y + b.height * 0.55, w = b.width + 6, x = b.x - 3; el('path', { class: 'strike', d: 'M' + x + ' ' + y + ' q ' + (w / 4) + ' -3 ' + (w / 2) + ' 0 t ' + (w / 2) + ' 0' }, pg); });
    Object.keys(groups).forEach(function (rid) { var g = groups[rid].g, r = groups[rid].hit; g.removeChild(r); var b = g.getBBox(), pad = 12; g.insertBefore(r, g.firstChild); r.setAttribute('x', b.x - pad); r.setAttribute('y', b.y - pad); r.setAttribute('width', b.width + pad * 2); r.setAttribute('height', b.height + pad * 2); r.setAttribute('rx', 18); });
    var card = $('#atlas-panel'), chips = $('#atlas-chips'), pimg = $('img', card), pact = $('.act', card), pt = $('h3', card), ptx = $('.text', card), ppl = $('.places', card);
    if (chips) Object.keys(A.regions).forEach(function (rid) { var li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.textContent = (META[rid] || {}).title || A.regions[rid].name; b.dataset.region = rid; b.setAttribute('aria-pressed', 'false'); b.addEventListener('click', function () { select(rid, true); }); li.appendChild(b); chips.appendChild(li); });
    var current = '';
    function select(rid, user) {
      if (rid === current) return; current = rid;
      Object.keys(groups).forEach(function (k) { var on = k === rid; groups[k].g.classList.toggle('on', on); $$('.place', groups[k].g).forEach(function (p) { p.classList.toggle('remembered', on); }); });
      if (chips) $$('button', chips).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.region === rid)); });
      var m = META[rid] || { act: '', title: A.regions[rid].name, text: '' }, names = Object.keys(P).filter(function (k) { return P[k].region === rid; }).map(function (k) { return P[k].name; });
      var swap = function () { pimg.src = IMG + 'region_' + rid + '.jpg'; pimg.alt = m.title + ', from The Last Atlas'; pact.textContent = m.act; pt.textContent = m.title; ptx.textContent = m.text; ppl.textContent = names.join(' · '); pimg.classList.remove('swap'); };
      if (user && !reduce) { pimg.classList.add('swap'); setTimeout(swap, 260); Sound.sfx('page', 0.4); } else swap();
      if (user) { var pr = card.getBoundingClientRect(); if (pr.top > innerHeight * 0.85 || pr.bottom < 80) card.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }); }
    }
    Object.keys(groups).forEach(function (rid) { var g = groups[rid].g; g.addEventListener('click', function () { select(rid, true); }); g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(rid, true); } }); });
    select('greywick', false);
    var atlasEl = host.closest('.atlas');
    if (reduce || !('IntersectionObserver' in window)) atlasEl.classList.add('drawn');
    else { var o = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { atlasEl.classList.add('drawn'); o.disconnect(); } }, { threshold: 0.25 }); o.observe(host); }
  }
})();
