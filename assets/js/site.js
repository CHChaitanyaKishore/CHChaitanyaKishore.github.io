// Masaala Chai Studios: the site's interactions. Everything here is an extra: links and text work without it, and
// anything that moves stops for "reduce motion".
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var store = {
    get: function (k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* private window: fine */ } }
  };

  // ---- the header brews solid once you leave the hero ----
  var head = $('.site-head');
  if (head && !head.classList.contains('always')) {
    var onScroll = function () { head.classList.toggle('solid', window.scrollY > 60); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // ---- reveal on scroll ----
  var revealEls = $$('[data-reveal]');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  // ---- parallax: hills and pictures that drift with the scroll and the pointer ----
  var layers = $$('[data-depth]');
  if (layers.length && !reduce) {
    var px = 0, py = 0, tx = 0, ty = 0, ticking = false;
    var paint = function () {
      ticking = false;
      tx += (px - tx) * 0.08; ty += (py - ty) * 0.08;
      var s = window.scrollY;
      layers.forEach(function (el) {
        var d = parseFloat(el.dataset.depth) || 0;
        el.style.transform = 'translate3d(' + (tx * d * 26).toFixed(2) + 'px,' + (s * d * 0.35 + ty * d * 10).toFixed(2) + 'px,0)';
      });
      if (Math.abs(px - tx) > 0.001 || Math.abs(py - ty) > 0.001) request();
    };
    var request = function () { if (!ticking) { ticking = true; requestAnimationFrame(paint); } };
    window.addEventListener('scroll', request, { passive: true });
    if (finePointer) {
      window.addEventListener('pointermove', function (e) {
        px = e.clientX / window.innerWidth - 0.5; py = e.clientY / window.innerHeight - 0.5; request();
      }, { passive: true });
    }
    request();
  }

  // ---- particles: spice motes over the hills, rain over the village ----
  function particles(canvas, kind) {
    if (!canvas || reduce || !canvas.getContext) return;
    var ctx = canvas.getContext('2d'), w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 1.5), items = [], running = false, raf = 0;
    var resize = function () {
      var r = canvas.getBoundingClientRect(); w = r.width; h = r.height;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = kind === 'rain' ? Math.round(w / 7) : Math.round(Math.min(70, w / 22));
      items = []; for (var i = 0; i < n; i++) items.push(spawn(true));
    };
    var spawn = function (anywhere) {
      if (kind === 'rain') return { x: Math.random() * (w + 200) - 100, y: anywhere ? Math.random() * h : -20, l: 10 + Math.random() * 16, v: 9 + Math.random() * 7, a: 0.12 + Math.random() * 0.2 };
      return { x: Math.random() * w, y: anywhere ? Math.random() * h : h + 10, r: 0.6 + Math.random() * 2.1, v: 0.15 + Math.random() * 0.45, s: Math.random() * Math.PI * 2, a: 0.25 + Math.random() * 0.5, c: Math.random() < 0.7 ? '243,196,120' : '246,235,217' };
    };
    var frame = function () {
      ctx.clearRect(0, 0, w, h);
      if (kind === 'rain') {
        ctx.lineCap = 'round';
        for (var i = 0; i < items.length; i++) {
          var d = items[i];
          ctx.strokeStyle = 'rgba(200,215,255,' + d.a + ')'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - d.l * 0.18, d.y + d.l); ctx.stroke();
          d.y += d.v; d.x -= d.v * 0.18;
          if (d.y > h + 20) items[i] = spawn(false);
        }
      } else {
        for (var j = 0; j < items.length; j++) {
          var m = items[j];
          m.s += 0.012; m.y -= m.v; m.x += Math.sin(m.s) * 0.35;
          var fade = Math.min(1, m.y / (h * 0.35));
          ctx.fillStyle = 'rgba(' + m.c + ',' + (m.a * fade).toFixed(3) + ')';
          ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill();
          if (m.y < -10) items[j] = spawn(false);
        }
      }
      if (running) raf = requestAnimationFrame(frame);
    };
    var start = function () { if (!running) { running = true; raf = requestAnimationFrame(frame); } };
    var stop = function () { running = false; cancelAnimationFrame(raf); };
    resize();
    window.addEventListener('resize', resize);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { es[0].isIntersecting && !document.hidden ? start() : stop(); }).observe(canvas);
    } else start();
    document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
  }
  particles($('canvas.motes'), 'motes');
  particles($('canvas.rain'), 'rain');

  // ---- the brass instrument: its needle has never pointed north; here it points at you ----
  var needle = $('.instrument .needle');
  if (needle) {
    var ang = 0, target = 0, idle = 0;
    var spin = function () {
      var diff = ((target - ang + 540) % 360) - 180; ang += diff * 0.12;
      needle.style.transform = 'rotate(' + ang.toFixed(2) + 'deg)';
      if (Math.abs(diff) > 0.2) requestAnimationFrame(spin);
    };
    var aimAt = function (x, y) {
      var r = needle.ownerSVGElement.getBoundingClientRect();
      target = Math.atan2(x - (r.left + r.width / 2), -(y - (r.top + r.height / 2))) * 180 / Math.PI;
      requestAnimationFrame(spin);
    };
    window.addEventListener('pointermove', function (e) { aimAt(e.clientX, e.clientY); }, { passive: true });
    window.addEventListener('pointerdown', function (e) { aimAt(e.clientX, e.clientY); }, { passive: true });
    if (!reduce) {
      // (with no pointer, it wanders between places, as the game's does)
      setInterval(function () { if (Date.now() - idle > 4000) { target = target + (Math.random() * 140 - 70); requestAnimationFrame(spin); } }, 2600);
      window.addEventListener('pointermove', function () { idle = Date.now(); }, { passive: true });
    }
  }

  // ---- the trailer: a still until it is clicked ----
  $$('.video[data-yt]').forEach(function (box) {
    var btn = $('button', box);
    if (!btn) return;
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + box.dataset.yt + '?autoplay=1&rel=0';
      f.title = box.dataset.title || 'Trailer';
      f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen';
      f.allowFullscreen = true;
      box.innerHTML = ''; box.appendChild(f);
    });
  });

  // ---- carousel and lightbox ----
  $$('.carousel').forEach(function (c) {
    var ul = $('ul', c), prev = $('[data-prev]', c), next = $('[data-next]', c);
    var step = function (dir) { var li = $('li', ul); ul.scrollBy({ left: dir * (li ? li.getBoundingClientRect().width + 14 : 400), behavior: reduce ? 'auto' : 'smooth' }); };
    if (prev) prev.addEventListener('click', function () { step(-1); });
    if (next) next.addEventListener('click', function () { step(1); });
  });
  var dlg = $('dialog.lightbox');
  if (dlg && typeof dlg.showModal === 'function') {
    var img = $('img', dlg), cap = $('p', dlg), set = [], at = 0;
    var show = function (i) { at = (i + set.length) % set.length; var a = set[at]; img.src = a.dataset.full; img.alt = ($('img', a) || {}).alt || ''; cap.textContent = a.dataset.caption || ''; };
    $$('a[data-full]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        set = $$('a[data-full]', a.closest('[data-gallery]') || document);
        show(set.indexOf(a)); dlg.showModal();
      });
    });
    $('.close', dlg).addEventListener('click', function () { dlg.close(); });
    $('.prev', dlg).addEventListener('click', function () { show(at - 1); });
    $('.next', dlg).addEventListener('click', function () { show(at + 1); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
  }

  // ---- tilt and spotlight on cards ----
  if (finePointer && !reduce) {
    $$('[data-tilt]').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = 'perspective(900px) rotateY(' + (x * 5).toFixed(2) + 'deg) rotateX(' + (-y * 5).toFixed(2) + 'deg) translateY(-3px)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
    $$('.features li').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--mx', (e.clientX - r.left) + 'px'); el.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  }

  // ---- pour a chai ----
  $$('.pour').forEach(function (box) {
    var cup = $('.pour-cup', box), out = $('.count', box);
    if (!cup) return;
    var n = parseInt(store.get('chai-poured') || '0', 10) || 0;
    var say = function () {
      if (!out) return;
      out.textContent = n === 0 ? '' : n === 1 ? 'One chai poured, on the house. The real one helps more.'
        : n + ' chais poured on this screen. You clearly mean it.';
    };
    say();
    cup.addEventListener('click', function () {
      box.classList.remove('poured'); void box.offsetWidth; box.classList.add('poured');
      n += 1; store.set('chai-poured', String(n)); setTimeout(say, reduce ? 0 : 1300);
    });
  });

  // ---- copy buttons (press kit) ----
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var t = document.getElementById(b.dataset.copy); if (!t) return;
      var text = t.innerText.trim();
      var done = function () { var o = b.textContent; b.textContent = 'Copied'; b.classList.add('done'); setTimeout(function () { b.textContent = o; b.classList.remove('done'); }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () { fallback(); });
      else fallback();
      function fallback() { var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) { /* nothing */ } ta.remove(); }
    });
  });

  // ---- the contact address, put together here so that simple scrapers don't find it ----
  $$('[data-email]').forEach(function (a) {
    var addr = a.dataset.user + '@' + a.dataset.domain;
    a.href = 'mailto:' + addr; if (!a.dataset.keep) a.textContent = addr;
  });

  // ---- the Atlas of Orthea, drawn from the game's own chart ----
  var host = $('#atlas-map');
  if (host && window.ATLAS) buildAtlas(host, window.ATLAS);

  function buildAtlas(host, A) {
    var NS = 'http://www.w3.org/2000/svg';
    var IMG = host.dataset.img || '../assets/img/';
    var META = {
      greywick: { act: 'Prologue · Act I', title: 'Greywick', text: 'A rain-soaked village where a girl insists her brother was real, and everyone else insists he never was.' },
      under: { act: 'Prologue · Act I', title: 'Under Greywick', text: 'A door that should not exist, a survey station buried for three hundred years, and the machine that still guards it.' },
      varrow: { act: 'Act I · The Road Beneath the Road', title: 'The Varrow Line', text: 'The relays that keep the roads where they belong, and a line that has started to fail.' },
      lowbridge: { act: 'Act II · The City That Cannot Be Lost', title: 'Lowbridge', text: 'The capital that is never late, and the bureau that decides what the maps are allowed to remember.' },
      furnace: { act: 'Act III · The Price of Continuity', title: 'The Furnace', text: 'Deep works beneath the river, where keeping the map whole is paid for in heat.' },
      beyond: { act: 'Act IV · The People Beyond the Map', title: 'Beyond the Map', text: 'Shores, woods and steadings that no official chart admits exist, and the people who live there anyway.' },
      pale: { act: 'Act V · The Pale Archive', title: 'The Pale Registry', text: 'Where every erased place is filed away, by people who would rather you did not read it.' },
      origin: { act: 'Act VI · The Origin', title: 'The Origin', text: 'The place from which all maps begin.' }
    };
    var el = function (tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
    var svg = el('svg', { viewBox: '-20 -16 1040 496', role: 'group', 'aria-label': 'The Atlas of Orthea, the chart from the game' });
    var defs = el('defs', {}, svg);
    var pg = el('radialGradient', { id: 'paperGrad', cx: '50%', cy: '45%', r: '75%' }, defs);
    el('stop', { offset: '0%', 'stop-color': '#efe3c8' }, pg); el('stop', { offset: '70%', 'stop-color': '#e2d0ab' }, pg); el('stop', { offset: '100%', 'stop-color': '#cdb48a' }, pg);
    var f = el('filter', { id: 'paperGrain' }, defs);
    el('feTurbulence', { type: 'fractalNoise', baseFrequency: '.9', numOctaves: '2', result: 'n' }, f);
    el('feColorMatrix', { type: 'matrix', values: '0 0 0 0 .35  0 0 0 0 .25  0 0 0 0 .15  0 0 0 .09 0' }, f);
    el('rect', { x: -20, y: -16, width: 1040, height: 496, class: 'paper' }, svg);
    el('rect', { x: -20, y: -16, width: 1040, height: 496, filter: 'url(#paperGrain)' }, svg);
    // compass rose
    var rose = el('g', { class: 'compass-rose', transform: 'translate(968 150)' }, svg);
    el('circle', { r: 26, fill: 'none', stroke: '#6d5136', 'stroke-width': 1 }, rose);
    el('path', { d: 'M0 -34 L6 0 L0 34 L-6 0Z', fill: '#6d5136' }, rose);
    el('path', { d: 'M-34 0 L0 5 L34 0 L0 -5Z', fill: '#8a6a49' }, rose);
    var nt = el('text', { y: -40, 'text-anchor': 'middle', style: 'font:600 11px var(--sans);fill:#6d5136;letter-spacing:2px' }, rose); nt.textContent = 'N?';

    var P = A.places;
    var curve = function (a, b, bend) {
      var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y, L = Math.sqrt(dx * dx + dy * dy) || 1;
      return 'M' + a.x + ' ' + a.y + ' Q' + (mx - dy / L * bend).toFixed(1) + ' ' + (my + dx / L * bend).toFixed(1) + ' ' + b.x + ' ' + b.y;
    };
    var roadsG = el('g', {}, svg), journeysG = el('g', {}, svg);
    A.roads.forEach(function (r, i) { if (P[r[0]] && P[r[1]]) el('path', { class: 'road', d: curve(P[r[0]], P[r[1]], (i % 2 ? 6 : -6)), 'data-a': r[0], 'data-b': r[1] }, roadsG); });
    A.journeys.forEach(function (r, i) { if (P[r[0]] && P[r[1]]) el('path', { class: 'journey', d: curve(P[r[0]], P[r[1]], (i % 2 ? 34 : -34)) }, journeysG); });

    var groups = {};
    Object.keys(A.regions).forEach(function (rid) {
      var R = A.regions[rid];
      var g = el('g', { class: 'region', 'data-region': rid, tabindex: '0', role: 'button', 'aria-label': (META[rid] ? META[rid].title : R.name) + ', ' + (META[rid] ? META[rid].act : '') }, svg);
      var hit = el('rect', { class: 'hit' }, g);
      var name = el('text', { class: 'rname', x: R.x, y: R.y + 14 }, g); name.textContent = R.name;
      Object.keys(P).forEach(function (pid) {
        var p = P[pid]; if (p.region !== rid) return;
        var pgp = el('g', { class: 'place', 'data-place': pid, transform: 'translate(' + p.x + ' ' + p.y + ')' }, g);
        el('circle', { r: 5 }, pgp);
        var t = el('text', { 'text-anchor': 'middle', y: p.label === 'above' ? -11 : 21 }, pgp); t.textContent = p.name;
        var tt = el('title', {}, pgp); tt.textContent = p.name;
      });
      groups[rid] = { g: g, hit: hit };
    });
    host.appendChild(svg);

    // after it is in the page: road lengths for the drawing, scribbles over the names, region outlines
    $$('.road', svg).forEach(function (p) { p.style.setProperty('--len', Math.ceil(p.getTotalLength())); });
    $$('.place', svg).forEach(function (pg) {
      var t = $('text', pg), b = t.getBBox(), y = b.y + b.height * 0.55, w = b.width + 6, x = b.x - 3;
      el('path', { class: 'strike', d: 'M' + x + ' ' + y + ' q ' + (w / 4) + ' -3 ' + (w / 2) + ' 0 t ' + (w / 2) + ' 0' }, pg);
    });
    Object.keys(groups).forEach(function (rid) {
      // (measured without the outline itself, which has no size yet and would stretch the box to the corner)
      var g = groups[rid].g, r = groups[rid].hit;
      g.removeChild(r);
      var b = g.getBBox(), pad = 12;
      g.insertBefore(r, g.firstChild);
      r.setAttribute('x', b.x - pad); r.setAttribute('y', b.y - pad); r.setAttribute('width', b.width + pad * 2); r.setAttribute('height', b.height + pad * 2);
      r.setAttribute('rx', 18);
    });

    var panel = $('#atlas-panel'), chips = $('#atlas-chips');
    var pimg = $('img', panel), pact = $('.act', panel), ptitle = $('h3', panel), ptext = $('.text', panel), pplaces = $('.places', panel);
    if (chips) {
      Object.keys(A.regions).forEach(function (rid) {
        var li = document.createElement('li'), b = document.createElement('button');
        b.type = 'button'; b.textContent = META[rid] ? META[rid].title : A.regions[rid].name; b.dataset.region = rid; b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', function () { select(rid, true); });
        li.appendChild(b); chips.appendChild(li);
      });
    }
    var current = '';
    function select(rid, user) {
      if (rid === current) return; current = rid;
      Object.keys(groups).forEach(function (k) {
        var on = k === rid; groups[k].g.classList.toggle('on', on);
        $$('.place', groups[k].g).forEach(function (p) { p.classList.toggle('remembered', on); });
      });
      if (chips) $$('button', chips).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.region === rid)); });
      var m = META[rid] || { act: '', title: A.regions[rid].name, text: '' };
      var names = Object.keys(P).filter(function (k) { return P[k].region === rid; }).map(function (k) { return P[k].name; });
      var swap = function () {
        pimg.src = IMG + 'region_' + rid + '.jpg'; pimg.alt = m.title + ', from The Last Atlas';
        pact.textContent = m.act; ptitle.textContent = m.title; ptext.textContent = m.text; pplaces.textContent = names.join(' · ');
        pimg.classList.remove('swap');
      };
      if (user && !reduce) { pimg.classList.add('swap'); setTimeout(swap, 260); } else swap();
      // (on a narrow screen the panel sits under the map: bring it into view)
      if (user) {
        var pr = panel.getBoundingClientRect();
        if (pr.top > window.innerHeight * 0.85 || pr.bottom < 80) panel.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
      }
    }
    Object.keys(groups).forEach(function (rid) {
      var g = groups[rid].g;
      g.addEventListener('click', function () { select(rid, true); });
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(rid, true); } });
    });
    select('greywick', false);

    var atlasEl = host.closest('.atlas');
    if (reduce || !('IntersectionObserver' in window)) atlasEl.classList.add('drawn');
    else {
      var o = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { atlasEl.classList.add('drawn'); o.disconnect(); } }, { threshold: 0.25 });
      o.observe(host);
    }
  }
})();
