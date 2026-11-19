/* ==========================================================================
   Boyu Wang · Academic Homepage Interactions
   - EN / ZH toggle (default English, remembers session preference)
   - ~1.2s non-blocking first-visit entrance animation + manual replay
     + same-tab refresh guard + prefers-reduced-motion respect
   - WeChat one-click copy & DreamTraj BibTeX copy
   - MyDesk 3-image gallery + keyboard-accessible Lightbox
   - Active section highlight & mobile drawer
   ========================================================================== */

(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };

  function isReducedMotion() {
    return Boolean(reduceMotionQuery && reduceMotionQuery.matches);
  }

  function getLang() {
    return root.getAttribute('data-lang') === 'zh' ? 'zh' : 'en';
  }

  /* ------------------------------------------------------------------------
     1. Toast Feedback
     ------------------------------------------------------------------------ */
  var toastEl = document.getElementById('toast');
  var toastTimer = null;

  function showToast(enMsg, zhMsg) {
    if (!toastEl) return;
    toastEl.textContent = getLang() === 'zh' ? zhMsg : enMsg;
    toastEl.classList.add('is-shown');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('is-shown');
    }, 2400);
  }

  /* ------------------------------------------------------------------------
     2. Bilingual Toggle (EN default / ZH switch)
     ------------------------------------------------------------------------ */
  var langToggleBtn = document.getElementById('lang-toggle');
  var translatable = Array.from(document.querySelectorAll('[data-label-zh], [data-alt-zh]'), function (element) {
    var attribute = element.hasAttribute('data-label-zh') ? 'aria-label' : 'alt';
    return { element: element, attribute: attribute, en: element.getAttribute(attribute), zh: element.dataset.labelZh || element.dataset.altZh };
  });

  function applyLanguage(lang, persist) {
    var normalized = lang === 'zh' ? 'zh' : 'en';
    root.setAttribute('data-lang', normalized);
    root.setAttribute('lang', normalized === 'zh' ? 'zh-CN' : 'en');
    document.title =
      normalized === 'zh'
        ? '王泊谕 · 个人学术主页'
        : 'Boyu Wang · Academic Homepage';

    if (persist) {
      try {
        sessionStorage.setItem('boyu_lang', normalized);
      } catch (e) {
        /* ignore */
      }
    }
    translatable.forEach(function (item) {
      item.element.setAttribute(item.attribute, item[normalized]);
    });
    syncGalleryCaption();
    syncLightboxCaption();
  }

  if (langToggleBtn) {
    langToggleBtn.addEventListener('click', function () {
      applyLanguage(getLang() === 'en' ? 'zh' : 'en', true);
      if (new URLSearchParams(location.search).has('lang')) {
        var url = new URL(location.href);
        url.searchParams.set('lang', getLang());
        try { history.replaceState(null, '', url.href); } catch (error) { /* file:// may disallow URL changes */ }
      }
    });
  }

  /* ------------------------------------------------------------------------
     3. First-Visit ~1.2s Entrance Animation & Replay Control
     ------------------------------------------------------------------------ */
  var introFinishTimer = null;

  function playIntroAnimation() {
    clearTimeout(introFinishTimer);
    root.classList.remove('intro-playing');
    root.classList.add('intro-pending');

    // Force style recalculation so keyframes restart cleanly
    void root.offsetWidth;

    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        root.classList.remove('intro-pending');
        root.classList.add('intro-playing');
        introFinishTimer = setTimeout(function () {
          root.classList.remove('intro-playing');
        }, 1320);
      });
    });
  }

  // Auto-play ONLY on first visit in this tab when motion is allowed
  if (root.classList.contains('intro-pending')) {
    if (isReducedMotion()) {
      root.classList.remove('intro-pending');
    } else {
      try {
        sessionStorage.setItem('boyu_intro_played', '1');
      } catch (e) {
        /* ignore */
      }
      playIntroAnimation();
    }
  }

  var replayBtn = document.getElementById('replay-intro');
  if (replayBtn) {
    replayBtn.addEventListener('click', function () {
      if (isReducedMotion()) {
        showToast(
          'Reduced motion is enabled in your system settings.',
          '您的系统已开启“减少动态效果”，已跳过动画播放。'
        );
        return;
      }
      playIntroAnimation();
    });
  }

  /* ------------------------------------------------------------------------
     4. Mobile Navigation Drawer
     ------------------------------------------------------------------------ */
  var menuToggle = document.getElementById('menu-toggle');
  var mobileDrawer = document.getElementById('mobile-drawer');

  if (menuToggle && mobileDrawer) {
    mobileDrawer.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        mobileDrawer.hidden = true;
        menuToggle.setAttribute('aria-expanded', 'false');
        menuToggle.focus();
      }
    });
    menuToggle.addEventListener('click', function () {
      var expanded = menuToggle.getAttribute('aria-expanded') === 'true';
      menuToggle.setAttribute('aria-expanded', String(!expanded));
      mobileDrawer.hidden = expanded;
    });

    mobileDrawer.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        menuToggle.setAttribute('aria-expanded', 'false');
        mobileDrawer.hidden = true;
        var target = document.getElementById(link.hash.slice(1));
        if (target) target.focus({ preventScroll: true });
      });
    });
  }

  /* ------------------------------------------------------------------------
     5. Clipboard Helper (WeChat Copy & BibTeX Copy)
     ------------------------------------------------------------------------ */
  function copyText(text, onSuccess, onFailure) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(onSuccess, function () {
        fallbackCopy(text, onSuccess, onFailure);
      });
    } else {
      fallbackCopy(text, onSuccess, onFailure);
    }
  }

  function fallbackCopy(text, onSuccess, onFailure) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    var active = document.activeElement;
    document.body.appendChild(area);
    area.select();
    var copied = false;
    try { copied = document.execCommand('copy'); } catch (error) { /* clipboard unavailable */ }
    area.remove();
    if (active && typeof active.focus === 'function') active.focus({ preventScroll: true });
    if (copied) onSuccess();
    else if (onFailure) onFailure();
  }

  var wechatBtn = document.getElementById('wechat-copy-btn');
  if (wechatBtn) {
    wechatBtn.addEventListener('click', function () {
      var id = wechatBtn.getAttribute('data-wechat');
      copyText(id, function () {
        showToast(
          'Copied WeChat ID: ' + id,
          '已复制微信号：' + id
        );
      }, function () {
        showToast('Copy manually: ' + id, '请手动复制：' + id);
      });
    });
  }

  var bibtexToggle = document.getElementById('bibtex-toggle');
  var bibtexBox = document.getElementById('dreamtraj-bibtex');
  var bibtexCopy = document.getElementById('bibtex-copy');
  var bibtexContent = document.getElementById('bibtex-content');

  if (bibtexToggle && bibtexBox) {
    bibtexToggle.addEventListener('click', function () {
      var isOpen = !bibtexBox.hidden;
      bibtexBox.hidden = isOpen;
      bibtexToggle.setAttribute('aria-expanded', String(!isOpen));
    });
  }

  if (bibtexCopy && bibtexContent) {
    bibtexCopy.addEventListener('click', function () {
      copyText(bibtexContent.textContent.trim(), function () {
        showToast('BibTeX copied to clipboard.', 'BibTeX 已复制到剪贴板。');
      }, function () {
        var range = document.createRange();
        range.selectNodeContents(bibtexContent);
        var selection = window.getSelection();
        if (selection) { selection.removeAllRanges(); selection.addRange(range); }
        showToast('Select and copy the BibTeX text.', '请手动复制 BibTeX 文本。');
      });
    });
  }

  /* ------------------------------------------------------------------------
     7. MyDesk 3-Image Interactive Gallery & Lightbox
     ------------------------------------------------------------------------ */
  var slides = [
    {
      src: './assets/MyDesk_Scene.webp',
      alt: 'MyDesk reconstructed 3D Gaussian Splatting scene',
      en: 'Reconstructed MyDesk 3DGS scene built from 109 self-captured multi-view desktop photos.',
      zh: '基于 109 张自采桌面多视角照片重建的 MyDesk 3DGS 场景渲染。'
    },
    {
      src: './assets/MyDesk_Selection.webp',
      alt: 'MyDesk instance selection comparison',
      en: 'Instance selection: original 3DGS render (left) vs. target book highlighted via instance identity encoding (right).',
      zh: '实例选择对比：原始 3DGS 渲染（左）与基于实例身份编码高亮的目标书本（右）。'
    },
    {
      src: './assets/MyDesk_Extraction.webp',
      alt: 'MyDesk clean 3D object extraction comparison',
      en: 'Clean object extraction: original render (left) vs. isolated 3D target instance extracted from the scene (right).',
      zh: '三维实例提取对比：原始场景渲染（左）与干净提取出的目标三维实例（右）。'
    }
  ];

  var currentSlide = 0;
  var mainImg = document.getElementById('gallery-main-img');
  var captionEl = document.getElementById('gallery-caption');
  var tabButtons = document.querySelectorAll('.gallery-tab');
  var thumbButtons = document.querySelectorAll('.thumb-btn');

  function syncGalleryCaption() {
    if (!captionEl) return;
    var item = slides[currentSlide];
    captionEl.textContent = item[getLang()];
    if (mainImg) mainImg.alt = getLang() === 'zh' ? item.zh : item.alt;
  }

  function setSlide(index) {
    currentSlide = (index + slides.length) % slides.length;
    var item = slides[currentSlide];
    if (mainImg) {
      mainImg.src = item.src;
      mainImg.alt = item.alt;
    }
    tabButtons.forEach(function (btn, idx) {
      var active = idx === currentSlide;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    thumbButtons.forEach(function (btn, idx) {
      btn.classList.toggle('is-active', idx === currentSlide);
      btn.setAttribute('aria-pressed', String(idx === currentSlide));
    });
    syncGalleryCaption();
  }

  tabButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      setSlide(Number(btn.getAttribute('data-slide')) || 0);
    });
  });

  thumbButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      setSlide(Number(btn.getAttribute('data-slide')) || 0);
    });
  });

  // Lightbox controls
  var lightbox = document.getElementById('lightbox');
  var lightboxImg = document.getElementById('lightbox-img');
  var lightboxCap = document.getElementById('lightbox-caption');
  var zoomBtn = document.getElementById('gallery-zoom-btn');
  var closeBtn = document.getElementById('lightbox-close');
  var prevBtn = document.getElementById('lightbox-prev');
  var nextBtn = document.getElementById('lightbox-next');

  function syncLightboxCaption() {
    if (!lightbox || !lightbox.open || !lightboxCap) return;
    var item = slides[currentSlide];
    lightboxCap.textContent = item[getLang()];
    if (lightboxImg) lightboxImg.alt = getLang() === 'zh' ? item.zh : item.alt;
  }

  function openLightbox() {
    if (!lightbox || !lightboxImg) return;
    var item = slides[currentSlide];
    lightboxImg.src = item.src;
    lightboxImg.alt = item.alt;
    if (!lightbox.open) lightbox.showModal();
    document.body.style.overflow = 'hidden';
    syncLightboxCaption();
    if (closeBtn) closeBtn.focus();
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.close();
  }

  function stepLightbox(delta) {
    setSlide(currentSlide + delta);
    if (lightboxImg) {
      lightboxImg.src = slides[currentSlide].src;
      lightboxImg.alt = slides[currentSlide].alt;
    }
    syncLightboxCaption();
  }

  if (zoomBtn) zoomBtn.addEventListener('click', openLightbox);
  if (closeBtn) closeBtn.addEventListener('click', closeLightbox);
  if (prevBtn) prevBtn.addEventListener('click', function () { stepLightbox(-1); });
  if (nextBtn) nextBtn.addEventListener('click', function () { stepLightbox(1); });

  if (lightbox) {
    lightbox.addEventListener('close', function () {
      document.body.style.overflow = '';
      if (zoomBtn) zoomBtn.focus({ preventScroll: true });
    });
    lightbox.querySelectorAll('[data-close-lightbox]').forEach(function (el) {
      el.addEventListener('click', closeLightbox);
    });
  }

  document.addEventListener('keydown', function (event) {
    if (!lightbox || !lightbox.open) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      stepLightbox(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });

  /* ------------------------------------------------------------------------
     8. Subtle Scroll Reveal & Active Nav Link Tracking
     ------------------------------------------------------------------------ */
  var sections = document.querySelectorAll('main section[id]');
  var navLinks = document.querySelectorAll('.site-nav .nav-link');

  if ('IntersectionObserver' in window) {
    if (!isReducedMotion()) {
      root.classList.add('js-reveal');
      var revealObs = new IntersectionObserver(
        function (entries, observer) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
      );
      document.querySelectorAll('.reveal').forEach(function (el) {
        revealObs.observe(el);
      });
    }

    var navObs = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var id = entry.target.getAttribute('id');
          navLinks.forEach(function (link) {
            link.classList.toggle('is-active', link.getAttribute('href') === '#' + id);
          });
        });
      },
      { rootMargin: '-28% 0px -58% 0px' }
    );
    sections.forEach(function (sec) {
      navObs.observe(sec);
    });
  }

  // Ensure document title matches initial language immediately
  setSlide(0);
  applyLanguage(getLang(), false);
})();
