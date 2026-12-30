/* محمد عبد الفتاح — interactions */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  root.classList.add('js');

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var motionOK = !reduce.matches;
  reduce.addEventListener && reduce.addEventListener('change', function (e) {
    motionOK = !e.matches;
    if (!motionOK && rafParticles) cancelAnimationFrame(rafParticles);
    else if (motionOK) startParticles();
  });

  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var ptr = { x: -9999, y: -9999 };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };

  /* ---------- reveal on scroll ---------- */
  var revealEls = $$('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* stagger children of [data-stagger] */
  $$('[data-stagger]').forEach(function (group) {
    $$(':scope > *', group).forEach(function (child, i) {
      child.style.transitionDelay = Math.min(i * 90, 480) + 'ms';
    });
  });

  /* safety net: only what is already on screen shows up, so below-the-fold
     blocks keep animating when the visitor scrolls to them */
  window.setTimeout(function () {
    var vh = window.innerHeight;
    revealEls.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < vh && r.bottom > 0) el.classList.add('is-in');
    });
  }, 2500);

  /* ---------- progress bar ---------- */
  var bar = $('#progressBar');
  var nav = $('#nav');

  /* ---------- counters ---------- */
  var counters = $$('[data-count]');
  var counted = false;
  function runCounters() {
    if (counted || !counters.length) return;
    counted = true;
    counters.forEach(function (el, idx) {
      var target = parseInt(el.getAttribute('data-count'), 10) || 0;
      if (!motionOK) { el.textContent = target; return; }
      var delay = idx * 140, dur = 1900;
      var start = performance.now() + delay;
      function step(t) {
        if (t < start) { requestAnimationFrame(step); return; }
        var p = Math.min((t - start) / dur, 1);
        var eased = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
        el.textContent = Math.round(target * eased);
        if (p < 1) requestAnimationFrame(step);
        else { el.textContent = target; el.classList.add('is-done'); }
      }
      requestAnimationFrame(step);
    });
  }
  if (counters.length) {
    if ('IntersectionObserver' in window) {
      var cio = new IntersectionObserver(function (en) {
        en.forEach(function (e) { if (e.isIntersecting) { runCounters(); cio.disconnect(); } });
      }, { threshold: 0.4 });
      counters.forEach(function (c) { cio.observe(c); });
    } else { runCounters(); }
  }

  /* ---------- scroll parallax (translate, so it stacks with tilt) ---------- */
  var parEls = $$('[data-par]').map(function (el) {
    return { el: el, sp: parseFloat(el.getAttribute('data-par')) || 0.05, top: 0, h: 0 };
  });
  function measurePar() {
    parEls.forEach(function (o) { o.el.style.translate = '0 0'; });
    parEls.forEach(function (o) {
      var r = o.el.getBoundingClientRect();
      o.top = r.top + (window.scrollY || doc.documentElement.scrollTop);
      o.h = r.height;
    });
  }
  if (parEls.length) {
    measurePar();
    window.addEventListener('resize', measurePar);
    window.addEventListener('load', measurePar);
  }

  /* ---------- scroll: progress, nav, active link, parallax ---------- */
  var sections = $$('main section[id]');
  var links = $$('.nav__links a');
  var ticking = false;

  function onScroll() {
    var y = window.scrollY || doc.documentElement.scrollTop;
    var h = doc.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
    if (nav) nav.classList.toggle('is-stuck', y > 40);

    var current = '';
    sections.forEach(function (s) {
      if (s.getBoundingClientRect().top <= 140) current = s.id;
    });
    links.forEach(function (a) {
      a.classList.toggle('is-active', a.getAttribute('href') === '#' + current);
    });

    if (motionOK) {
      parEls.forEach(function (o) {
        var mid = (o.top - y + o.h / 2) - window.innerHeight / 2;
        var off = Math.max(-26, Math.min(26, mid * -o.sp));
        o.el.style.translate = '0 ' + off.toFixed(2) + 'px';
      });
    }
    if (motionOK) {
      $$('[data-float]').forEach(function (el) {
        var r = el.getBoundingClientRect();
        var mid = r.top + r.height / 2 - window.innerHeight / 2;
        el.style.setProperty('--py', (mid * -0.035).toFixed(2) + 'px');
      });
    }
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* ---------- cursor spotlight ---------- */
  var spot = $('.spotlight');
  if (spot && motionOK) {
    var sTick = false, mx = 50, my = 15;
    window.addEventListener('pointermove', function (e) {
      mx = (e.clientX / window.innerWidth) * 100;
      my = (e.clientY / window.innerHeight) * 100;
      if (canvas) {
        var cr = canvas.getBoundingClientRect();
        ptr.x = e.clientX - cr.left;
        ptr.y = e.clientY - cr.top;
      }
      if (!sTick) {
        sTick = true;
        requestAnimationFrame(function () {
          spot.style.setProperty('--mx', mx + '%');
          spot.style.setProperty('--my', my + '%');
          sTick = false;
        });
      }
    }, { passive: true });
  }

  /* ---------- mobile menu ---------- */
  var burger = $('#burger'), menu = $('#menu');
  function setMenu(open) {
    if (!burger || !menu) return;
    burger.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'إغلاق القائمة' : 'فتح القائمة');
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', open ? 'false' : 'true');
    doc.body.classList.toggle('is-locked', open);
  }
  if (burger) burger.addEventListener('click', function () {
    setMenu(!menu.classList.contains('is-open'));
  });
  if (menu) $$('a', menu).forEach(function (a) {
    a.addEventListener('click', function () { setMenu(false); });
  });
  doc.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') setMenu(false);
  });

  /* ---------- tilt ---------- */
  if (motionOK && window.matchMedia('(hover:hover)').matches) {
    $$('[data-tilt]').forEach(function (el) {
      var r = null;
      el.addEventListener('pointerenter', function () {
        r = el.getBoundingClientRect();
        el.classList.add('is-tilting');
      });
      el.addEventListener('pointermove', function (e) {
        if (!r) return;
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = 'perspective(900px) rotateX(' + (-py * 5).toFixed(2) + 'deg) rotateY(' + (px * 6).toFixed(2) + 'deg) translateY(-4px)';
      });
      el.addEventListener('pointerleave', function () {
        el.classList.remove('is-tilting');
        el.style.transform = '';
        r = null;
      });
    });
  }

  /* ---------- magnetic buttons ---------- */
  if (motionOK && window.matchMedia('(hover:hover)').matches) {
    $$('.magnet').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left - r.width / 2) * 0.16;
        var y = (e.clientY - r.top - r.height / 2) * 0.22;
        el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + (y - 3).toFixed(1) + 'px)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }

  /* ---------- hero particle field ---------- */
  var canvas = $('#field');
  var rafParticles = null, pts = [], ctx = null, W = 0, H = 0, dpr = 1;

  function sizeCanvas() {
    if (!canvas) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    var r = canvas.parentElement.getBoundingClientRect();
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function buildPoints() {
    var n = Math.min(70, Math.max(26, Math.round((W * H) / 26000)));
    pts = [];
    for (var i = 0; i < n; i++) {
      pts.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: Math.random() * 1.6 + 0.5,
        vx: (Math.random() - 0.5) * 0.16,
        vy: (Math.random() - 0.5) * 0.16,
        warm: Math.random() > 0.72
      });
    }
  }

  function drawParticles() {
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i];
      var rdx = p.x - ptr.x, rdy = p.y - ptr.y;
      var rd2 = rdx * rdx + rdy * rdy;
      if (rd2 < 19000 && rd2 > 1) {
        var push = (1 - rd2 / 19000) * 0.9;
        p.x += (rdx / Math.sqrt(rd2)) * push;
        p.y += (rdy / Math.sqrt(rd2)) * push;
      }
      p.x += p.vx; p.y += p.vy;
      if (p.x < -10) p.x = W + 10; if (p.x > W + 10) p.x = -10;
      if (p.y < -10) p.y = H + 10; if (p.y > H + 10) p.y = -10;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.warm ? 'rgba(176,124,72,.5)' : 'rgba(174,40,42,.45)';
      ctx.fill();
    }
    for (var a = 0; a < pts.length; a++) {
      for (var b = a + 1; b < pts.length; b++) {
        var dx = pts[a].x - pts[b].x, dy = pts[a].y - pts[b].y;
        var d2 = dx * dx + dy * dy;
        if (d2 < 15000) {
          ctx.beginPath();
          ctx.moveTo(pts[a].x, pts[a].y);
          ctx.lineTo(pts[b].x, pts[b].y);
          ctx.strokeStyle = 'rgba(174,40,42,' + (0.16 * (1 - d2 / 15000)).toFixed(3) + ')';
          ctx.lineWidth = 0.7;
          ctx.stroke();
        }
      }
    }
    rafParticles = requestAnimationFrame(drawParticles);
  }

  function startParticles() {
    if (!canvas || !motionOK) return;
    sizeCanvas(); buildPoints();
    if (rafParticles) cancelAnimationFrame(rafParticles);
    rafParticles = requestAnimationFrame(drawParticles);
  }

  if (canvas) {
    startParticles();
    var rz;
    window.addEventListener('resize', function () {
      clearTimeout(rz);
      rz = setTimeout(function () {
        if (!motionOK) return;
        if (rafParticles) cancelAnimationFrame(rafParticles);
        startParticles();
      }, 220);
    }, { passive: true });
    doc.addEventListener('visibilitychange', function () {
      if (doc.hidden) { if (rafParticles) cancelAnimationFrame(rafParticles); rafParticles = null; }
      else if (motionOK) startParticles();
    });
  }

  /* ---------- portrait motion: scroll drift, pointer parallax, live glow ---------- */
  var heroEl = $('.hero'), mediaEl = $('.hero__media');
  if (mediaEl && motionOK) {
    var pX = 0, pY = 0, tX = 0, tY = 0, sY = 0, tSY = 0, sC = 1, tSC = 1;
    var heroOn = true, loopOn = false, rafP = null;

    function applyVars() {
      mediaEl.style.setProperty('--px', pX.toFixed(3));
      mediaEl.style.setProperty('--py', pY.toFixed(3));
      mediaEl.style.setProperty('--sy', sY.toFixed(1));
      mediaEl.style.setProperty('--sc', sC.toFixed(4));
      mediaEl.style.setProperty('--glow', (1 + (1 - Math.abs(pX)) * 0.05).toFixed(3));
    }

    function loop() {
      if (!heroOn) { loopOn = false; return; }
      pX += (tX - pX) * 0.055;
      pY += (tY - pY) * 0.055;
      sY += (tSY - sY) * 0.12;
      sC += (tSC - sC) * 0.12;
      applyVars();
      rafP = requestAnimationFrame(loop);
    }
    function kick() {
      if (!loopOn) { loopOn = true; rafP = requestAnimationFrame(loop); }
    }

    if (heroEl) {
      heroEl.addEventListener('pointermove', function (e) {
        tX = (e.clientX / window.innerWidth - 0.5) * 2;
        tY = (e.clientY / window.innerHeight - 0.5) * 2;
        kick();
      }, { passive: true });
      heroEl.addEventListener('pointerleave', function () { tX = 0; tY = 0; kick(); });
    }

    window.addEventListener('scroll', function () {
      var y = window.scrollY || 0;
      tSY = -Math.min(y, 900) * 0.075;
      tSC = 1 + Math.min(y / 2400, 0.055);
      kick();
    }, { passive: true });

    if ('IntersectionObserver' in window && heroEl) {
      new IntersectionObserver(function (en) {
        heroOn = en[0].isIntersecting;
        if (heroOn) kick();
      }, { threshold: 0 }).observe(heroEl);
    }
    applyVars();
  }

  /* ---------- lightbox ---------- */
  var tiles = $$('.tile');
  var lb = $('#lightbox'), lbImg = $('#lbImg'), lbCap = $('#lbCap');
  var lbIndex = 0, lastFocus = null;

  function openLB(i) {
    if (!lb || !tiles.length) return;
    lbIndex = (i + tiles.length) % tiles.length;
    var t = tiles[lbIndex];
    lbImg.src = t.getAttribute('data-src');
    lbImg.alt = $('img', t) ? $('img', t).alt : '';
    lbCap.textContent = t.getAttribute('data-cap') || '';
    lastFocus = doc.activeElement;
    lb.classList.add('is-open');
    lb.setAttribute('aria-hidden', 'false');
    doc.body.classList.add('is-locked');
    $('#lbClose').focus();
  }
  function closeLB() {
    if (!lb) return;
    lb.classList.remove('is-open');
    lb.setAttribute('aria-hidden', 'true');
    doc.body.classList.remove('is-locked');
    if (lastFocus) lastFocus.focus();
  }

  tiles.forEach(function (t, i) {
    t.addEventListener('click', function () { openLB(i); });
  });
  if (lb) {
    $('#lbClose').addEventListener('click', closeLB);
    $('#lbPrev').addEventListener('click', function () { openLB(lbIndex - 1); });
    $('#lbNext').addEventListener('click', function () { openLB(lbIndex + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLB(); });
    doc.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeLB();
      if (e.key === 'ArrowLeft') openLB(lbIndex + 1);
      if (e.key === 'ArrowRight') openLB(lbIndex - 1);
    });
    var sx = 0;
    lb.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 55) openLB(lbIndex + (dx > 0 ? 1 : -1));
    }, { passive: true });
  }

  /* ---------- year ---------- */
  var yr = $('#year');
  if (yr) yr.textContent = new Date().getFullYear().toString().replace(/\d/g, function (d) {
    return '٠١٢٣٤٥٦٧٨٩'[+d];
  });

  /* ---------- marquee reacts to scroll direction ---------- */
  if (motionOK) {
    var track = $('#marquee');
    var lastY = window.scrollY, dirTimer = null;
    window.addEventListener('scroll', function () {
      var y = window.scrollY;
      var dir = y > lastY ? -1 : 1;
      lastY = y;
      if (!track) return;
      track.style.animationDirection = dir === 1 ? 'reverse' : 'normal';
      clearTimeout(dirTimer);
      dirTimer = setTimeout(function () { track.style.animationDirection = 'normal'; }, 900);
    }, { passive: true });
  }
})();

/* ============================================================
   MOTION LAYER — staged entrances, scroll-linked depth,
   pointer reward, press feedback. Nothing here touches content,
   colour, spacing or layout; it only moves what already exists.
   ============================================================ */
(function () {
  'use strict';
  var doc = document;
  var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  var on = !mq.matches;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var hoverFine = window.matchMedia('(hover:hover)').matches;

  mq.addEventListener && mq.addEventListener('change', function (e) {
    on = !e.matches;
    if (!on) resetMotion();
  });

  function resetMotion() {
    $$('.section').forEach(function (s) {
      s.style.removeProperty('--sp'); s.style.removeProperty('--spv');
      s.style.removeProperty('--imgz');
    });
    var n = $('#nav'); if (n) n.classList.remove('is-hidden');
  }

  /* ---------- 1. directional arrivals: hero choreography, then every
     section block alternating right / left as it comes into view ---------- */
  var hero = $('.hero');
  var heroDelay = { eyebrow: 0, hero__media: 1100, hero__role: 900, hero__lead: 1080, hero__actions: 1500, hero__facts: 1700 };

  function placeArrivals() {
    $$('.hero, .section').forEach(function (sec) {
      $$('.reveal', sec).forEach(function (el, i) {
        if (el.dataset.mvdir) return;
        el.dataset.mvdir = '1';
        var key = Object.keys(heroDelay).filter(function (k) { return el.classList.contains(k); })[0];
        el.style.setProperty('--dir', key === 'hero__media' ? -1 : (i % 2 === 0 ? 1 : -1));
        el.style.setProperty('--sd', (key ? heroDelay[key] : Math.min(i * 110, 550)) + 'ms');
      });
    });
    if (hero) {
      $$('.hero__title .line>span', hero).forEach(function (sp, i) {
        sp.style.setProperty('--sd', (i * 160) + 'ms');
      });
      $$('.hero .chip', hero).forEach(function (c, i) {
        c.style.setProperty('--sd', (2350 + i * 250) + 'ms');
      });
    }
  }
  placeArrivals();

  if (hero) {
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { hero.classList.add('is-ready'); });
    });
    window.setTimeout(function () { hero.classList.add('is-ready'); }, 900);
  }

  /* ---------- 2. word-by-word headlines ---------- */
  function wrapWords(el, ctr) {
    Array.prototype.slice.call(el.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        var frag = doc.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(function (w) {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.appendChild(doc.createTextNode(' ')); return; }
          var sp = doc.createElement('span');
          sp.className = 'w';
          sp.style.setProperty('--i', ctr.n++);
          sp.textContent = w;
          frag.appendChild(sp);
        });
        el.replaceChild(frag, n);
      } else if (n.nodeType === 1 && n.tagName !== 'BR' && !n.classList.contains('w')) {
        wrapWords(n, ctr);
      }
    });
  }
  $$('.section__title, .contact__title').forEach(function (el) {
    if (el.dataset.wordsDone) return;
    wrapWords(el, { n: 0 });
    el.dataset.wordsDone = '1';
  });

  /* ---------- 2b. catch-up: a fast flick can jump past a block before the
     observer sees it, so anything that has entered the viewport gets revealed ---------- */
  var pending = $$('.reveal').filter(function (el) { return !el.classList.contains('is-in'); });
  function catchUp() {
    if (!pending.length) return;
    var vh = window.innerHeight, rest = [];
    pending.forEach(function (el) {
      if (el.getBoundingClientRect().top < vh * 0.94) el.classList.add('is-in');
      else rest.push(el);
    });
    pending = rest;
  }
  catchUp();

  /* ---------- 3. scroll-linked depth ---------- */
  var secs = $$('.section');
  var nav = $('#nav');
  var media = $('.hero__media');
  var lastY = window.scrollY || 0, lastT = performance.now(), navHidden = false;
  var track = $('#marquee');
  var ticking = false;

  function frame() {
    ticking = false;
    var y = window.scrollY || doc.documentElement.scrollTop;
    var vh = window.innerHeight;
    if (on) {
      secs.forEach(function (s) {
        var r = s.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return;
        var p = clamp((vh - r.top) / (vh + r.height), 0, 1);
        s.style.setProperty('--sp', p.toFixed(3));
        s.style.setProperty('--spv', (p * 2 - 1).toFixed(3));
        s.style.setProperty('--imgz', (Math.abs(p * 2 - 1) * 0.035).toFixed(4));
      });
      /* nav steps aside while reading forward, returns on the way up */
      if (nav && !doc.body.classList.contains('is-locked')) {
        var dy = y - lastY;
        if (y < 120) { if (navHidden) { nav.classList.remove('is-hidden'); navHidden = false; } }
        else if (dy > 6 && !navHidden) { nav.classList.add('is-hidden'); navHidden = true; }
        else if (dy < -6 && navHidden) { nav.classList.remove('is-hidden'); navHidden = false; }
      }
      /* touch screens have no pointer: give the portrait depth from the scroll */
      if (media && !hoverFine && y < vh * 1.4) {
        var hp = clamp(y / vh, 0, 1);
        media.style.setProperty('--rx', (hp * 5).toFixed(2) + 'deg');
        media.style.setProperty('--ry', (hp * -4).toFixed(2) + 'deg');
      }
      /* marquee picks up speed with the scroll */
      if (track) {
        var now = performance.now();
        var v = Math.abs(y - lastY) / Math.max(now - lastT, 16);
        var dur = clamp(38 - v * 900, 14, 52);
        track.style.setProperty('--mq-dur', dur.toFixed(1) + 's');
      }
    }
    catchUp();
    lastY = y; lastT = performance.now();
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(frame); }
  }, { passive: true });
  frame();

  /* ---------- 4. medallion: pointer tilt, layered depth ---------- */
  if (media && on && hoverFine) {
    var tx = 0, ty = 0, cx = 0, cy = 0, run = false;
    function tiltLoop() {
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      media.style.setProperty('--rx', (cy * -3.2).toFixed(2) + 'deg');
      media.style.setProperty('--ry', (cx * 4.2).toFixed(2) + 'deg');
      if (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) requestAnimationFrame(tiltLoop);
      else run = false;
    }
    var heroEl = $('.hero');
    heroEl.addEventListener('pointermove', function (e) {
      var r = heroEl.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
      if (!run) { run = true; requestAnimationFrame(tiltLoop); }
    }, { passive: true });
    heroEl.addEventListener('pointerleave', function () {
      tx = 0; ty = 0;
      if (!run) { run = true; requestAnimationFrame(tiltLoop); }
    });
  }

  /* ---------- 5. pointer reward on cards ---------- */
  if (on && hoverFine) {
    $$('.work__card, .mini, .about__media, .about__list li').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--hx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
        el.style.setProperty('--hy', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
      }, { passive: true });
    });
    /* magnetic pull on the nav button too */
    var navCta = $('.nav__cta');
    if (navCta) {
      navCta.addEventListener('pointermove', function (e) {
        var r = navCta.getBoundingClientRect();
        var x = (e.clientX - r.left - r.width / 2) * 0.14;
        var yy = (e.clientY - r.top - r.height / 2) * 0.2;
        navCta.style.transform = 'translate(' + x.toFixed(1) + 'px,' + (yy - 2).toFixed(1) + 'px)';
      });
      navCta.addEventListener('pointerleave', function () { navCta.style.transform = ''; });
    }
  }
})();
