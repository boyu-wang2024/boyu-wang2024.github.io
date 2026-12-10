/* Boyu Wang · homepage interactions
   语言切换、手机菜单、入场动画、微信复制、BibTeX、图集与灯箱。一般无需修改。 */
(function () {
  'use strict';
  var root = document.documentElement;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var lang = function () { return root.getAttribute('data-lang') === 'zh' ? 'zh' : 'en'; };
  var reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var store = {
    get: function (s, k) { try { return window[s].getItem(k); } catch (e) { return null; } },
    set: function (s, k, v) { try { window[s].setItem(k, v); } catch (e) {} }
  };

  /* ---------- language ---------- */
  $$('img[data-alt-zh]').forEach(function (img) { img.setAttribute('data-alt-en', img.getAttribute('alt') || ''); });

  function applyLang(l) {
    root.setAttribute('data-lang', l);
    root.setAttribute('lang', l === 'zh' ? 'zh-CN' : 'en');
    $$('img[data-alt-zh]').forEach(function (img) { img.setAttribute('alt', img.getAttribute('data-alt-' + l)); });
    var cap = $('.gallery-cap');
    if (cap) cap.textContent = cap.getAttribute('data-cap-' + l);
    document.title = l === 'zh' ? '王泊谕 · 个人学术主页' : 'Boyu Wang · Academic Homepage';
  }
  applyLang(lang());
  $('#lang-toggle').addEventListener('click', function () {
    var next = lang() === 'en' ? 'zh' : 'en';
    applyLang(next);
    store.set('localStorage', 'boyu_lang', next);
  });

  /* ---------- header: scrolled state, mobile menu, active link ---------- */
  var header = $('.site-header');
  var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var nav = $('#site-nav'), menuBtn = $('#menu-btn');
  function setMenu(open) {
    nav.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  menuBtn.addEventListener('click', function () { setMenu(!nav.classList.contains('is-open')); });
  $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('click', function (e) {
    if (nav.classList.contains('is-open') && !nav.contains(e.target) && !menuBtn.contains(e.target)) setMenu(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); }
  });

  var links = $$('a', nav);
  var ind = $('.nav-ind', nav);
  var sections = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
  var activeLink = null;
  function moveInd(a) {
    if (!ind || !a || !a.offsetWidth) return;
    ind.style.setProperty('--x', (a.offsetLeft + a.offsetWidth / 2 - 9) + 'px');
    ind.classList.add('is-on');
  }
  function markActive() {
    var y = window.scrollY + window.innerHeight * 0.3, current = sections[0];
    sections.forEach(function (s) { if (s && s.offsetTop <= y) current = s; });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = sections[sections.length - 1];
    links.forEach(function (a, i) {
      var on = sections[i] === current;
      a.classList.toggle('is-active', on);
      if (on) { a.setAttribute('aria-current', 'true'); activeLink = a; } else a.removeAttribute('aria-current');
    });
    if (!nav.matches(':hover')) moveInd(activeLink);
  }
  links.forEach(function (a) { a.addEventListener('mouseenter', function () { moveInd(a); }); });
  nav.addEventListener('mouseleave', function () { moveInd(activeLink); });

  var progress = $('.progress');
  function onProgress() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.setProperty('--p', max > 0 ? Math.min(1, window.scrollY / max).toFixed(4) : 0);
  }
  window.addEventListener('scroll', function () { markActive(); onProgress(); }, { passive: true });
  window.addEventListener('resize', function () { markActive(); onProgress(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(markActive);
  markActive(); onProgress();

  /* ---------- scroll reveal (fails open) ---------- */
  var reveals = $$('.reveal').concat($$('.section'), $$('.site-footer'));
  var onReveal = [];
  function revealed(el) {
    if (el.classList.contains('is-in')) return;
    el.classList.add('is-in');
    onReveal.forEach(function (fn) { fn(el); });
  }
  if (reduceMotion || !('IntersectionObserver' in window)) {
    reveals.forEach(revealed);
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { revealed(en.target); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.01 });
    reveals.forEach(function (el) { io.observe(el); });
    // safety net: anything above the viewport (e.g. after an anchor jump) is shown
    window.addEventListener('scroll', function () {
      reveals.forEach(function (el) { if (el.getBoundingClientRect().top < window.innerHeight) revealed(el); });
    }, { passive: true });
  }

  /* =========================================================
     Hero robotic arm — a small kinematic chain.
     j1 = shoulder, j2 = elbow, j3 = wrist (degrees, relative to parent).
     Intro: unfold from START to REST. Afterwards: gentle idle motion,
     a slight lean toward the pointer, and a tracer gliding along the 6-DoF path.
     ========================================================= */
  var J = ['j1', 'j2', 'j3'].map(function (id) { return document.getElementById(id); });
  var flower = $('#flower'), fingerL = $('#finger-l'), fingerR = $('#finger-r');
  var REST = [-10.5, 38.9, 0];
  var START = [-30, 78, -42];
  var q = REST.slice(), fAng = 0, grip = 0;
  var qOut = [$('#q1'), $('#q2'), $('#q3')];
  var fmt = function (v) { return (v < 0 ? '−' : '') + Math.abs(v).toFixed(1) + '°'; };

  function setPose() {
    for (var i = 0; i < 3; i++) J[i].setAttribute('transform', 'rotate(' + q[i].toFixed(2) + ')');
    flower.setAttribute('transform', 'rotate(' + fAng.toFixed(2) + ' 0 -50)');
    fingerL.setAttribute('transform', 'translate(' + (-grip).toFixed(2) + ' 0)');
    fingerR.setAttribute('transform', 'translate(' + grip.toFixed(2) + ' 0)');
  }
  var lastReadout = 0;
  function setReadout(now) {
    if (now - lastReadout < 90) return;
    lastReadout = now;
    for (var i = 0; i < 3; i++) qOut[i].textContent = fmt(q[i]);
  }

  var easeOutBack = function (x) { var c1 = 1.25, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  var easeInOut = function (x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };

  var pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  var heroEl = $('#about'), artEl = $('#hero-art');
  heroEl.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    var r = artEl.getBoundingClientRect();
    pointer.tx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 2)));
    pointer.ty = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height / 2)));
  });
  heroEl.addEventListener('pointerleave', function () { pointer.tx = 0; pointer.ty = 0; });

  // trajectory tracer
  var path = $('#traj-path'), tracer = $('#tracer'), poses = $$('.pose');
  var L = path.getTotalLength();
  var poseLen = poses.map(function (g) {
    var m = /translate\(([\d.]+)[ ,]+([\d.]+)\)/.exec(g.getAttribute('transform')), best = 0, bd = 1e9;
    for (var s = 0; s <= L; s += 2) {
      var p = path.getPointAtLength(s), d = Math.pow(p.x - m[1], 2) + Math.pow(p.y - m[2], 2);
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  });
  var TRACE_EVERY = 7.5, TRACE_DUR = 2.6, traceT0 = 0;
  function updateTracer(now) {
    var ph = (now / 1000 - traceT0) % TRACE_EVERY;
    if (now / 1000 < traceT0 || ph > TRACE_DUR) {
      tracer.setAttribute('opacity', '0');
      poses.forEach(function (g) { g.classList.remove('hit'); });
      return;
    }
    var u = easeInOut(ph / TRACE_DUR), len = u * L, p = path.getPointAtLength(len);
    tracer.setAttribute('transform', 'translate(' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ')');
    var fade = Math.min(1, ph / .2, (TRACE_DUR - ph) / .35);
    tracer.setAttribute('opacity', fade.toFixed(2));
    poses.forEach(function (g, i) { g.classList.toggle('hit', Math.abs(len - poseLen[i]) < 14); });
  }

  var intro = { on: false, t0: 0 };
  function startIntro(now) {
    intro.on = true; intro.t0 = now;
    traceT0 = now / 1000 + 1.6;
    q = START.slice(); grip = 3; fAng = 0; setPose();
  }

  var heroVisible = true, lastT = 0;
  function tickArm(now) {
    var t = now / 1000, dt = Math.min(.05, (now - (lastT || now)) / 1000);
    lastT = now;
    pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 3);
    pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 3);
    var target = [
      REST[0] + 1.1 * Math.sin(t * .55) - pointer.x * 1.2 + pointer.y * .8,
      REST[1] + 1.8 * Math.sin(t * .8 + 1) + pointer.x * 1.5 - pointer.y * 2.5,
      REST[2] + 3.2 * Math.sin(t * 1.05 + 2) + pointer.x * 6 - pointer.y * 2.5
    ];
    var fTarget = 3.5 * Math.sin(t * 1.3 + .5) + pointer.x * 4;
    if (intro.on) {
      var p = Math.min(1, (now - intro.t0) / 1100), k = easeOutBack(p);
      for (var i = 0; i < 3; i++) q[i] = START[i] + (target[i] - START[i]) * k;
      grip = 3 * (1 - Math.min(1, p * 1.6));
      fAng = fTarget * p;
      if (p >= 1) intro.on = false;
    } else {
      var a = Math.min(1, dt * 4);
      for (var j = 0; j < 3; j++) q[j] += (target[j] - q[j]) * a;
      fAng += (fTarget - fAng) * a;
      grip += (0 - grip) * a;
    }
    setPose(); setReadout(now); updateTracer(now);
  }

  /* footer mini arm: unfolds when the footer comes into view, then idles */
  var M = ['m1', 'm2', 'm3'].map(function (id) { return document.getElementById(id); });
  var M_REST = [20, 62, -20], M_FOLD = [-34, 128, -70];
  var mq = M_REST.slice(), mini = { on: false, t0: 0, visible: false, wave: 0 };
  var footerSig = $('.footer-sig');
  function setMini() { for (var i = 0; i < 3; i++) M[i].setAttribute('transform', 'rotate(' + mq[i].toFixed(2) + ')'); }
  function tickMini(now) {
    var t = now / 1000;
    var w = mini.wave ? Math.max(0, 1 - (now - mini.wave) / 1400) : 0;
    var target = [
      M_REST[0] + 1.5 * Math.sin(t * .7),
      M_REST[1] + 2.5 * Math.sin(t * .9 + 1) - 14 * Math.sin(w * Math.PI),
      M_REST[2] + 4 * Math.sin(t * 1.2) + 18 * Math.sin(w * Math.PI * 3) * w
    ];
    if (mini.on) {
      var p = Math.min(1, (now - mini.t0) / 1200), k = easeOutBack(p);
      for (var i = 0; i < 3; i++) mq[i] = M_FOLD[i] + (target[i] - M_FOLD[i]) * k;
      if (p >= 1) mini.on = false;
    } else {
      for (var j = 0; j < 3; j++) mq[j] += (target[j] - mq[j]) * .12;
    }
    setMini();
  }

  var rafId = 0;
  function loop(now) {
    rafId = 0;
    if (document.hidden) return;
    if (heroVisible) tickArm(now);
    if (mini.visible) tickMini(now);
    if (heroVisible || mini.visible) rafId = requestAnimationFrame(loop);
  }
  function kick() { if (!rafId && !reduceMotion) { lastT = 0; rafId = requestAnimationFrame(loop); } }

  if (!reduceMotion) {
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { heroVisible = en[0].isIntersecting; if (heroVisible) kick(); }).observe(heroEl);
      new IntersectionObserver(function (en) {
        mini.visible = en[0].isIntersecting;
        if (mini.visible && !mini.started) { mini.started = true; mini.on = true; mini.t0 = performance.now(); mq = M_FOLD.slice(); setMini(); }
        if (mini.visible) kick();
      }).observe(footerSig);
    }
    footerSig.addEventListener('pointerenter', function () { mini.wave = performance.now(); });
    document.addEventListener('visibilitychange', kick);
  }

  /* ---------- intro: once per tab, replayable ---------- */
  var introTimer;
  function endIntroLater() {
    clearTimeout(introTimer);
    introTimer = setTimeout(function () { root.classList.remove('intro'); }, 1800);
  }
  if (root.classList.contains('intro')) {
    store.set('sessionStorage', 'boyu_intro', '1');
    startIntro(performance.now());
    endIntroLater();
  } else {
    traceT0 = performance.now() / 1000 + .8;
  }
  kick();
  $('#replay').addEventListener('click', function () {
    if (reduceMotion) return;
    root.classList.remove('intro');
    void root.offsetWidth; // restart CSS animations
    root.classList.add('intro');
    startIntro(performance.now());
    endIntroLater();
    kick();
  });

  /* ---------- copy helpers ---------- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      ok ? resolve() : reject();
    });
  }
  var toast = $('#toast'), toastTimer;
  function showToast(msg, warn, sticky) {
    toast.textContent = msg;
    toast.classList.toggle('is-warn', !!warn);
    toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('is-on'); }, sticky ? 9000 : 2400);
  }

  var wechat = $('#wechat-btn');
  wechat.addEventListener('click', function () {
    var id = wechat.getAttribute('data-wechat');
    copyText(id).then(function () {
      showToast(lang() === 'zh' ? '已复制微信号：' + id : 'WeChat ID copied: ' + id);
    }, function () {
      showToast(lang() === 'zh' ? '无法自动复制，请手动复制：' + id : 'Couldn’t copy automatically — WeChat ID: ' + id, true, true);
    });
  });

  /* ---------- BibTeX ---------- */
  $$('[data-bib-toggle]').forEach(function (btn) {
    var panel = document.getElementById(btn.getAttribute('aria-controls'));
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      panel.hidden = !open;
    });
    var copyBtn = $('[data-copy-bib]', panel);
    copyBtn.addEventListener('click', function () {
      var label = copyBtn.innerHTML;
      copyText($('code', panel).textContent).then(function () {
        copyBtn.textContent = lang() === 'zh' ? '已复制' : 'Copied';
      }, function () {
        copyBtn.textContent = lang() === 'zh' ? '请手动选择复制' : 'Select to copy';
      });
      setTimeout(function () { copyBtn.innerHTML = label; }, 1800);
    });
  });

  /* ---------- MyDesk gallery ---------- */
  $$('[data-gallery]').forEach(function (g) {
    var main = $('.gallery-main', g), img = $('img', main), cap = $('.gallery-cap', g);
    var thumbs = $$('.thumb', g);
    function select(i) {
      var t = thumbs[i];
      thumbs.forEach(function (x, j) { x.setAttribute('aria-selected', j === i ? 'true' : 'false'); });
      img.src = t.getAttribute('data-src');
      img.setAttribute('data-alt-en', t.getAttribute('data-alt-en'));
      img.setAttribute('data-alt-zh', t.getAttribute('data-alt-zh'));
      img.alt = t.getAttribute('data-alt-' + lang());
      cap.setAttribute('data-cap-en', t.getAttribute('data-cap-en'));
      cap.setAttribute('data-cap-zh', t.getAttribute('data-cap-zh'));
      cap.textContent = t.getAttribute('data-cap-' + lang());
      main.setAttribute('data-index', String(i));
    }
    thumbs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(i); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          var n = (i + (e.key === 'ArrowRight' ? 1 : thumbs.length - 1)) % thumbs.length;
          select(n); thumbs[n].focus();
        }
      });
    });
  });

  /* ---------- lightbox ---------- */
  var lb = $('#lightbox'), lbImg = $('img', lb), lbCap = $('figcaption', lb);
  var group = [], idx = 0, opener = null;

  function itemsFor(name) {
    var gallery = $('[data-gallery="' + name + '"]');
    if (gallery) {
      return $$('.thumb', gallery).map(function (t) {
        return { src: t.getAttribute('data-src'), en: t.getAttribute('data-alt-en'), zh: t.getAttribute('data-alt-zh') };
      });
    }
    return $$('[data-lightbox="' + name + '"] img').map(function (im) {
      return { src: im.getAttribute('src'), en: im.getAttribute('data-alt-en') || im.alt, zh: im.getAttribute('data-alt-zh') || im.alt };
    });
  }
  function render() {
    var it = group[idx];
    lbImg.src = it.src;
    lbImg.alt = it[lang()];
    lbCap.textContent = it[lang()] + (group.length > 1 ? '  ·  ' + (idx + 1) + ' / ' + group.length : '');
  }
  function openLb(name, i, from) {
    group = itemsFor(name); idx = i || 0; opener = from;
    lb.classList.toggle('is-single', group.length < 2);
    render();
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
    $('.lb-close', lb).focus();
  }
  function closeLb() {
    lb.hidden = true;
    document.body.style.overflow = '';
    if (opener) opener.focus();
  }
  function step(d) { if (group.length > 1) { idx = (idx + d + group.length) % group.length; render(); } }

  $$('[data-lightbox]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      openLb(btn.getAttribute('data-lightbox'), parseInt(btn.getAttribute('data-index') || '0', 10), btn);
    });
  });
  $('.lb-close', lb).addEventListener('click', closeLb);
  $('.lb-prev', lb).addEventListener('click', function () { step(-1); });
  $('.lb-next', lb).addEventListener('click', function () { step(1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
  document.addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); closeLb(); }
    else if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'Tab') {
      var f = $$('button', lb).filter(function (b) { return b.offsetParent !== null && getComputedStyle(b).visibility !== 'hidden'; });
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
})();
