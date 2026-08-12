(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasFinePointer = window.matchMedia('(any-pointer: fine) and (any-hover: hover)').matches;

  // Runs each enhancement in isolation — a bug in one (e.g. the custom cursor)
  // can never take down the ones that already ran (header, nav, reveals, lightbox).
  function safeInit(name, fn) {
    try { fn(); } catch (err) { console.error(`[tales-of-lens:${name}]`, err); }
  }

  // ---------- Shared spring engine ----------
  // Semi-implicit Euler damped spring, driven by one shared rAF loop.
  // stiffness/damping presets approximate Apple's "response + damping ratio" model.
  const SPRING = {
    drag: { stiffness: 400, damping: 30 },   // magnetic pull / tilt-follow — a little life (ζ≈0.75)
    press: { stiffness: 520, damping: 46 },  // press feedback — critically damped, no jiggle
    trail: { stiffness: 140, damping: 24 },  // cursor-ring lag — smooth, no overshoot
  };

  function createSpringEngine() {
    const active = new Set();
    let running = false;
    let lastTime = 0;

    function tick(now) {
      const dt = Math.min((now - lastTime) / 1000, 0.032);
      lastTime = now;
      active.forEach((spring) => {
        spring._step(dt);
        if (spring._settled()) {
          spring.value = spring.target;
          spring.velocity = 0;
          active.delete(spring);
        }
        if (spring.onUpdate) spring.onUpdate(spring.value);
      });
      if (active.size > 0) {
        requestAnimationFrame(tick);
      } else {
        running = false;
      }
    }

    return {
      wake(spring) {
        active.add(spring);
        if (!running) {
          running = true;
          lastTime = performance.now();
          requestAnimationFrame(tick);
        }
      },
    };
  }

  function makeSpring(engine, { stiffness = 240, damping = 30, mass = 1 } = {}) {
    const spring = {
      value: 0,
      velocity: 0,
      target: 0,
      onUpdate: null,
      set(v) { spring.value = v; spring.velocity = 0; spring.target = v; },
      to(v) { spring.target = v; engine.wake(spring); },
      _step(dt) {
        const force = -stiffness * (spring.value - spring.target);
        const damp = -damping * spring.velocity;
        const accel = (force + damp) / mass;
        spring.velocity += accel * dt;
        spring.value += spring.velocity * dt;
      },
      _settled() {
        return Math.abs(spring.value - spring.target) < 0.01 && Math.abs(spring.velocity) < 0.01;
      },
    };
    return spring;
  }

  // Wires several springs to one shared "apply" callback (reads every spring's
  // current value each time any one of them updates).
  function combine(springs, apply) {
    springs.forEach((s) => { s.onUpdate = apply; });
  }

  const engine = createSpringEngine();

  // ---------- Core (must never break) ----------

  function initHeader() {
    const header = document.getElementById('siteHeader');
    if (!header) return;
    const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  function initMobileNav() {
    const navToggle = document.getElementById('navToggle');
    const mainNav = document.getElementById('mainNav');
    if (!navToggle || !mainNav) return;

    navToggle.addEventListener('click', () => {
      const isOpen = mainNav.classList.toggle('is-open');
      navToggle.classList.toggle('is-open', isOpen);
      navToggle.setAttribute('aria-expanded', String(isOpen));
    });
    mainNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mainNav.classList.remove('is-open');
        navToggle.classList.remove('is-open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  function initFooterYear() {
    const yearEl = document.getElementById('year');
    if (yearEl) yearEl.textContent = new Date().getFullYear();
  }

  function initReveal() {
    const targets = Array.from(document.querySelectorAll('[data-reveal]'));
    if (!targets.length) return;

    // Stagger siblings that reveal together (e.g. hero eyebrow/title/tagline/actions).
    const groups = new Map();
    targets.forEach((el) => {
      const parent = el.parentElement;
      if (!groups.has(parent)) groups.set(parent, []);
      groups.get(parent).push(el);
    });
    groups.forEach((siblings) => {
      siblings.forEach((el, i) => {
        el.style.transitionDelay = `${Math.min(i * 80, 400)}ms`;
      });
    });

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      targets.forEach((el) => {
        el.style.transitionDelay = '0ms';
        el.classList.add('is-visible');
      });
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    targets.forEach((el) => observer.observe(el));
  }

  function initFilters() {
    const filterTabs = document.querySelectorAll('.filter-tab');
    const galleryItems = document.querySelectorAll('.gallery-item');
    if (!filterTabs.length) return;

    function applyFilter(filter) {
      filterTabs.forEach((t) => {
        const isMatch = t.dataset.filter === filter;
        t.classList.toggle('is-active', isMatch);
        t.setAttribute('aria-selected', String(isMatch));
      });
      galleryItems.forEach((item) => {
        const matches = filter === 'all' || item.dataset.category === filter;
        item.classList.toggle('is-hidden', !matches);
      });
    }

    filterTabs.forEach((tab) => {
      tab.addEventListener('click', () => applyFilter(tab.dataset.filter));
    });

    document.querySelectorAll('[data-filter-link]').forEach((link) => {
      link.addEventListener('click', () => applyFilter(link.dataset.filterLink));
    });
  }

  // A real carousel: 5 photo boxes exist at all times, each holding a
  // "role" of -2..2 (far-hidden-left, side-left, center, side-right,
  // far-hidden-right). Clicking next/prev shifts every box's role by one —
  // the center becomes a side, a side becomes the new center, etc. — using
  // the SAME photo, just repositioned. Only the box falling off the
  // trailing edge gets recycled with a brand-new photo onto the opposite
  // hidden edge. So exactly one new photo ever enters; nothing "swaps."
  function initHeroSlider() {
    const track = document.getElementById('heroSliderTrack');
    const prevBtn = document.getElementById('heroPrev');
    const nextBtn = document.getElementById('heroNext');
    if (!track || !prevBtn || !nextBtn) return;

    const figures = Array.from(track.querySelectorAll('.hero-photo'));
    if (figures.length < 5) return;

    const HERO_PHOTOS = [
      { src: 'images/hero-1.jpg', alt: 'Bride and groom sharing a close moment' },
      { src: 'images/hero-2.jpg', alt: 'Couple walking hand in hand' },
      { src: 'images/hero-3.jpg', alt: 'Bride and groom smiling together outdoors' },
      { src: 'images/hero-4.jpg', alt: 'Couple embracing, candid moment' },
      { src: 'images/hero-5.jpg', alt: 'Close-up of the couple holding hands' },
      { src: 'images/hero-6.jpg', alt: 'Bride and groom, foreheads touching' },
      { src: 'images/hero-7.jpg', alt: 'Bridal portrait in traditional jewellery' },
      { src: 'images/hero-8.jpg', alt: 'Close-up bridal portrait with veil' },
      { src: 'images/hero-9.jpg', alt: 'Couple seated together, candid portrait' },
    ];

    const SIDE_SCALE = 0.62;
    const FAR_SCALE = 0.5;
    const GAP = 14;
    const GLIDE_MS = 620;
    const FLUID_EASE = 'cubic-bezier(0.65, 0, 0.35, 1)';

    // Every photo in the pool is fetched once, right away, so no click ever
    // has to wait on the network.
    HERO_PHOTOS.forEach((photo) => {
      const probe = new Image();
      probe.src = photo.src;
    });

    let baseIndex = 0; // pool index currently shown at role 0 (center)
    let animating = false;

    const state = figures.map((el, i) => ({
      el,
      img: el.querySelector('img'),
      role: i - 2, // DOM order seeds initial roles: -2, -1, 0, 1, 2
    }));

    function photoFor(role) {
      const n = HERO_PHOTOS.length;
      return HERO_PHOTOS[((baseIndex + role) % n + n) % n];
    }

    // Reads the CSS-defined intrinsic width, not the transformed rendered
    // size — every figure shares one CSS width, so scale() must never be
    // read back through getBoundingClientRect (it'd return the scaled size).
    function geometry() {
      const mainW = parseFloat(getComputedStyle(figures[0]).width);
      const sideW = mainW * SIDE_SCALE;
      const farW = mainW * FAR_SCALE;
      const nearOffset = mainW / 2 + GAP + sideW / 2;
      const farOffset = nearOffset + sideW / 2 + GAP + farW / 2;
      return { nearOffset, farOffset };
    }

    function configFor(role, geo) {
      switch (role) {
        case 0: return { x: 0, scale: 1, opacity: 1, z: 3 };
        case -1: return { x: -geo.nearOffset, scale: SIDE_SCALE, opacity: 0.85, z: 2 };
        case 1: return { x: geo.nearOffset, scale: SIDE_SCALE, opacity: 0.85, z: 2 };
        case -2: return { x: -geo.farOffset, scale: FAR_SCALE, opacity: 0, z: 1 };
        default: return { x: geo.farOffset, scale: FAR_SCALE, opacity: 0, z: 1 };
      }
    }

    function styleFor(cfg) {
      return {
        transform: `translate3d(-50%, -50%, 0) translate3d(${cfg.x}px, 0, 0) scale(${cfg.scale})`,
        opacity: cfg.opacity,
      };
    }

    function applyStatic(item, cfg) {
      item.el.style.transition = 'none';
      const s = styleFor(cfg);
      item.el.style.transform = s.transform;
      item.el.style.opacity = String(s.opacity);
      item.el.style.zIndex = String(cfg.z);
    }

    function render() {
      const geo = geometry();
      state.forEach((item) => {
        const photo = photoFor(item.role);
        item.img.src = photo.src;
        item.img.alt = photo.alt;
        applyStatic(item, configFor(item.role, geo));
      });
    }

    function setBusy(isBusy) {
      animating = isBusy;
      prevBtn.disabled = isBusy;
      nextBtn.disabled = isBusy;
    }

    async function go(delta) {
      if (animating) return;

      if (prefersReducedMotion) {
        baseIndex += delta;
        render();
        return;
      }

      setBusy(true);
      const geo = geometry();
      const leavingRole = delta > 0 ? -2 : 2;
      const enteringRole = delta > 0 ? 2 : -2;

      const animations = [];
      let leaving = null;

      state.forEach((item) => {
        if (item.role === leavingRole) { leaving = item; return; }
        const from = styleFor(configFor(item.role, geo));
        item.role -= delta;
        const to = styleFor(configFor(item.role, geo));
        animations.push(
          item.el.animate(
            [
              { transform: from.transform, opacity: from.opacity },
              { transform: to.transform, opacity: to.opacity },
            ],
            { duration: GLIDE_MS, easing: FLUID_EASE, fill: 'forwards' }
          ).finished.catch(() => {})
        );
      });

      baseIndex += delta;

      // The recycled box never travels across the visible area — it's
      // invisible at both its old and new position, so it just teleports.
      if (leaving) {
        leaving.role = enteringRole;
        const photo = photoFor(leaving.role);
        leaving.img.src = photo.src;
        leaving.img.alt = photo.alt;
        applyStatic(leaving, configFor(leaving.role, geo));
      }

      await Promise.all(animations);

      state.forEach((item) => {
        if (item === leaving) return;
        item.el.getAnimations().forEach((a) => a.cancel());
        applyStatic(item, configFor(item.role, geo));
      });

      setBusy(false);
    }

    prevBtn.addEventListener('click', () => go(-1));
    nextBtn.addEventListener('click', () => go(1));

    render();
  }

  function initLightbox() {
    const lightbox = document.getElementById('lightbox');
    const lightboxImage = document.getElementById('lightboxImage');
    const lightboxCaption = document.getElementById('lightboxCaption');
    const lightboxClose = document.getElementById('lightboxClose');
    const galleryItems = document.querySelectorAll('.gallery-item');
    if (!lightbox || !lightboxImage || !lightboxCaption || !lightboxClose) return;

    let lastFocused = null;

    const openLightbox = (item) => {
      const img = item.querySelector('img');
      const caption = item.querySelector('.gallery-caption');
      if (!img) return;
      lightboxImage.src = img.src.replace(/\/\d+\/\d+$/, '/1400/1750');
      lightboxImage.alt = img.alt;
      lightboxCaption.textContent = caption ? caption.textContent : '';
      lastFocused = document.activeElement;
      lightbox.hidden = false;
      requestAnimationFrame(() => lightbox.classList.add('is-open'));
      lightboxClose.focus();
      document.body.style.overflow = 'hidden';
    };

    const closeLightbox = () => {
      lightbox.classList.remove('is-open');
      document.body.style.overflow = '';
      window.setTimeout(() => { lightbox.hidden = true; }, prefersReducedMotion ? 0 : 300);
      if (lastFocused) lastFocused.focus();
    };

    galleryItems.forEach((item) => {
      item.addEventListener('click', () => openLightbox(item));
    });
    lightboxClose.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !lightbox.hidden) closeLightbox();
    });
  }

  function initCountUp() {
    const els = document.querySelectorAll('.stat-number[data-count-to]');
    if (!els.length) return;
    const seen = new WeakSet();

    function animate(el) {
      if (seen.has(el)) return;
      seen.add(el);
      const target = parseFloat(el.dataset.countTo);
      const suffix = el.dataset.suffix || '';
      const decimals = el.dataset.countTo.includes('.') ? el.dataset.countTo.split('.')[1].length : 0;

      if (prefersReducedMotion || Number.isNaN(target)) {
        el.textContent = target.toFixed(decimals) + suffix;
        return;
      }

      const duration = 1100;
      const start = performance.now();
      function frame(now) {
        const t = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = (target * eased).toFixed(decimals) + suffix;
        if (t < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }

    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animate(entry.target);
            obs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.6 });
      els.forEach((el) => obs.observe(el));
    } else {
      els.forEach(animate);
    }
  }

  // ---------- Decorative enhancements (desktop, fine pointer, motion-OK only) ----------

  function initMagneticButtons() {
    const targets = document.querySelectorAll('.hero-actions .btn, .header-actions .btn-whatsapp');
    targets.forEach((el) => {
      const x = makeSpring(engine, SPRING.drag);
      const y = makeSpring(engine, SPRING.drag);
      const s = makeSpring(engine, SPRING.press);
      s.set(1);

      const apply = () => {
        el.style.transform = `translate3d(${x.value.toFixed(2)}px, ${y.value.toFixed(2)}px, 0) scale(${s.value.toFixed(3)})`;
      };
      combine([x, y, s], apply);

      el.addEventListener('pointermove', (e) => {
        const rect = el.getBoundingClientRect();
        x.to((e.clientX - (rect.left + rect.width / 2)) * 0.35);
        y.to((e.clientY - (rect.top + rect.height / 2)) * 0.35);
      });
      el.addEventListener('pointerleave', () => { x.to(0); y.to(0); s.to(1); });
      el.addEventListener('pointerdown', () => s.to(0.94));
      el.addEventListener('pointerup', () => s.to(1));
    });
  }

  function initGalleryTilt() {
    document.querySelectorAll('.gallery-item').forEach((card) => {
      const rx = makeSpring(engine, SPRING.drag);
      const ry = makeSpring(engine, SPRING.drag);
      const s = makeSpring(engine, SPRING.press);
      s.set(1);

      const apply = () => {
        card.style.transform = `perspective(800px) rotateX(${rx.value.toFixed(2)}deg) rotateY(${ry.value.toFixed(2)}deg) scale(${s.value.toFixed(3)})`;
      };
      combine([rx, ry, s], apply);

      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width - 0.5;
        const py = (e.clientY - rect.top) / rect.height - 0.5;
        rx.to(py * -8);
        ry.to(px * 8);
      });
      card.addEventListener('pointerleave', () => { rx.to(0); ry.to(0); s.to(1); });
      card.addEventListener('pointerdown', () => s.to(0.97));
      card.addEventListener('pointerup', () => s.to(1));
    });
  }

  function initCustomCursor() {
    const dot = document.querySelector('.cursor-dot');
    const ring = document.querySelector('.cursor-ring');
    const label = ring ? ring.querySelector('.cursor-ring-label') : null;
    if (!dot || !ring || !label) return;

    document.documentElement.classList.add('has-custom-cursor');

    const ringX = makeSpring(engine, SPRING.trail);
    const ringY = makeSpring(engine, SPRING.trail);
    const applyRing = () => {
      ring.style.transform = `translate3d(${ringX.value.toFixed(2)}px, ${ringY.value.toFixed(2)}px, 0)`;
    };
    combine([ringX, ringY], applyRing);

    let initialized = false;
    window.addEventListener('pointermove', (e) => {
      dot.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      if (!initialized) {
        initialized = true;
        ringX.set(e.clientX);
        ringY.set(e.clientY);
        applyRing();
      } else {
        ringX.to(e.clientX);
        ringY.to(e.clientY);
      }
    });

    const hoverTargets = document.querySelectorAll(
      '.gallery-item, .btn, .filter-tab, .contact-link, .service-card a, .nav-toggle, .lightbox-close, .logo, .main-nav a'
    );
    hoverTargets.forEach((el) => {
      el.addEventListener('pointerenter', () => {
        ring.classList.add('is-active');
        label.textContent = el.classList.contains('gallery-item') ? 'View' : '';
      });
      el.addEventListener('pointerleave', () => {
        ring.classList.remove('is-active');
        label.textContent = '';
      });
    });
  }

  // ---------- Run ----------

  safeInit('header', initHeader);
  safeInit('mobileNav', initMobileNav);
  safeInit('footerYear', initFooterYear);
  safeInit('reveal', initReveal);
  safeInit('filters', initFilters);
  safeInit('lightbox', initLightbox);
  safeInit('countUp', initCountUp);
  safeInit('heroSlider', initHeroSlider);

  if (hasFinePointer && !prefersReducedMotion) {
    safeInit('magneticButtons', initMagneticButtons);
    safeInit('galleryTilt', initGalleryTilt);
    safeInit('customCursor', initCustomCursor);
  }
})();
