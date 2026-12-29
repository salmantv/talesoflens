/* =============================================================================
   TALES OF LENS — CORE JS  (shared on every page)
   Header state · mobile menu · scroll reveals · line-split · magnetic buttons ·
   intro loader · floating WhatsApp · shared lightbox · config injection.
   Each enhancement is isolated so one failure can't take down the rest.
   ========================================================================== */
(() => {
  "use strict";
  const S = window.SITE || {};
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));

  function safe(name, fn) {
    try {
      fn();
    } catch (e) {
      console.error(`[tol:${name}]`, e);
    }
  }

  const waLink = () =>
    `https://wa.me/${S.whatsapp}?text=${encodeURIComponent(
      S.whatsappText || "Hi Tales of Lens"
    )}`;

  /* ---------- Config injection ---------------------------------------------
     Elements with [data-site="key"] get their text set from window.SITE.
     Elements with [data-wa] become WhatsApp links. [data-year] gets the year. */
  safe("config", () => {
    $$("[data-site]").forEach((el) => {
      const v = S[el.dataset.site];
      if (v != null) el.textContent = v;
    });
    $$("[data-wa]").forEach((a) => {
      a.href = waLink();
      a.target = "_blank";
      a.rel = "noopener";
    });
    $$("[data-tel]").forEach((a) => (a.href = `tel:${S.phone}`));
    $$("[data-ig]").forEach((a) => {
      a.href = S.instagram;
      a.target = "_blank";
      a.rel = "noopener";
    });
    $$("[data-year]").forEach((el) => {
      el.textContent = new Date().getFullYear();
    });
  });

  /* ---------- Header: solid-on-scroll + hide-on-scroll-down ---------------- */
  safe("header", () => {
    const header = $(".site-header");
    if (!header) return;
    const hasHero = document.body.classList.contains("has-hero");
    let last = 0;
    const onScroll = () => {
      const y = window.scrollY;
      if (hasHero) header.classList.toggle("is-solid", y > window.innerHeight * 0.72);
      else header.classList.toggle("is-solid", y > 10);
      // hide when scrolling down past the fold, show on scroll up
      if (y > 240 && y > last + 4) header.classList.add("is-hidden");
      else if (y < last - 4) header.classList.remove("is-hidden");
      last = y;
    };
    if (!hasHero) header.classList.add("is-solid");
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  });

  /* ---------- Mobile menu --------------------------------------------------- */
  safe("menu", () => {
    const toggle = $(".nav-toggle");
    const menu = $(".mobile-menu");
    if (!toggle || !menu) return;
    const close = $(".mobile-menu__close", menu);
    const links = $$(".mobile-menu__links a", menu);
    links.forEach((a, i) => a.style.setProperty("--i", i));
    let open = false;
    const setOpen = (v) => {
      open = v;
      menu.classList.toggle("is-open", v);
      document.body.classList.toggle("menu-open", v);
      toggle.setAttribute("aria-expanded", String(v));
      if (v) (close || links[0])?.focus();
      else toggle.focus();
    };
    toggle.addEventListener("click", () => setOpen(!open));
    close?.addEventListener("click", () => setOpen(false));
    links.forEach((a) => a.addEventListener("click", () => setOpen(false)));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && open) setOpen(false);
    });
  });

  /* ---------- Scroll reveals ----------------------------------------------- */
  safe("reveal", () => {
    const items = $$("[data-reveal], [data-reveal-img], [data-split]");
    if (!items.length) return;
    if (reduce || !("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("is-in");
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );
    items.forEach((el) => io.observe(el));
  });

  /* ---------- Line-split for [data-split] headings ------------------------- */
  safe("split", () => {
    if (reduce) return;
    $$("[data-split]").forEach((el) => {
      if (el.dataset.splitDone) return;
      const words = el.textContent.trim().split(/\s+/);
      el.textContent = "";
      const line = document.createElement("span");
      line.className = "line";
      const inner = document.createElement("span");
      inner.textContent = words.join(" ");
      line.appendChild(inner);
      el.appendChild(line);
      el.dataset.splitDone = "1";
    });
  });

  /* ---------- Magnetic buttons (fine pointer only) ------------------------- */
  safe("magnetic", () => {
    if (!fine || reduce) return;
    $$("[data-magnetic], .btn").forEach((el) => {
      const strength = 0.28;
      el.addEventListener("mousemove", (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * strength;
        const y = (e.clientY - r.top - r.height / 2) * strength;
        el.style.transform = `translate(${x}px, ${y}px)`;
      });
      el.addEventListener("mouseleave", () => (el.style.transform = ""));
    });
  });

  /* ---------- Intro loader (home only, once per session) ------------------- */
  safe("intro", () => {
    const intro = $("[data-intro]");
    if (!intro) return;
    let seen = false;
    try {
      seen = sessionStorage.getItem("tol_intro") === "1";
    } catch (_) {}
    if (reduce || seen) {
      intro.remove();
      return;
    }
    document.body.style.overflow = "hidden";
    const finish = () => {
      intro.classList.add("is-done");
      document.body.style.overflow = "";
      try {
        sessionStorage.setItem("tol_intro", "1");
      } catch (_) {}
      setTimeout(() => intro.remove(), 900);
    };
    setTimeout(finish, 1150);
  });

  /* ---------- Shared lightbox ----------------------------------------------
     Markup contract (included on pages that need it):
     <div class="lightbox" id="lightbox" role="dialog" aria-modal="true" hidden> … </div>
     Any element inside [data-lightbox] with [data-full] + [data-caption] opens it. */
  safe("lightbox", () => {
    const box = $("#lightbox");
    if (!box) return;
    const imgEl = $(".lightbox__img", box);
    const capEl = $(".lightbox__foot", box);
    const counter = $(".lightbox__counter", box);
    const closeBtn = $(".lightbox__close", box);
    const prevBtn = $(".lightbox__prev", box);
    const nextBtn = $(".lightbox__next", box);
    let group = [];
    let idx = 0;
    let lastFocus = null;

    const collect = (trigger) => {
      const container = trigger.closest("[data-lightbox]") || document;
      // Only visible triggers (respects active portfolio filter). Exclude items
      // mid fade-out (.is-hidden, opacity:0 but still display:block for ~420ms)
      // so the lightbox group/counter never includes soon-to-vanish photos.
      return $$("[data-full]", container).filter(
        (el) =>
          el === trigger ||
          (el.offsetParent !== null && !el.classList.contains("is-hidden"))
      );
    };
    const render = () => {
      const el = group[idx];
      if (!el) return;
      imgEl.classList.remove("is-ready");
      const src = el.dataset.full;
      const caption = el.dataset.caption || "";
      const pre = new Image();
      pre.onload = () => {
        imgEl.src = src;
        imgEl.alt = caption;
        requestAnimationFrame(() => imgEl.classList.add("is-ready"));
      };
      pre.src = src;
      if (capEl) capEl.textContent = caption;
      if (counter)
        counter.textContent = `${String(idx + 1).padStart(2, "0")} / ${String(
          group.length
        ).padStart(2, "0")}`;
    };
    const open = (trigger) => {
      group = collect(trigger);
      idx = Math.max(0, group.indexOf(trigger));
      lastFocus = document.activeElement;
      box.hidden = false;
      requestAnimationFrame(() => box.classList.add("is-open"));
      document.body.classList.add("lightbox-open");
      render();
      closeBtn?.focus();
    };
    const close = () => {
      box.classList.remove("is-open");
      document.body.classList.remove("lightbox-open");
      setTimeout(() => {
        box.hidden = true;
        imgEl.src = "";
      }, 450);
      lastFocus?.focus();
    };
    const go = (d) => {
      idx = (idx + d + group.length) % group.length;
      render();
    };

    document.addEventListener("click", (e) => {
      const t = e.target.closest("[data-full]");
      if (t) {
        e.preventDefault();
        open(t);
      }
    });
    closeBtn?.addEventListener("click", close);
    prevBtn?.addEventListener("click", () => go(-1));
    nextBtn?.addEventListener("click", () => go(1));
    box.addEventListener("click", (e) => {
      if (e.target === box || e.target.classList.contains("lightbox__stage")) close();
    });
    document.addEventListener("keydown", (e) => {
      if (box.hidden) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    });
    // Touch swipe
    let sx = 0;
    box.addEventListener("touchstart", (e) => (sx = e.touches[0].clientX), {
      passive: true,
    });
    box.addEventListener(
      "touchend",
      (e) => {
        const dx = e.changedTouches[0].clientX - sx;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
      },
      { passive: true }
    );
  });

  /* ---------- Crossfade slideshow for [data-slideshow] --------------------- */
  safe("slideshow", () => {
    $$("[data-slideshow]").forEach((root) => {
      const slides = $$(".slide", root);
      if (slides.length < 2) return;
      const counter = $("[data-slide-counter]", root);
      const prev = $("[data-slide-prev]", root);
      const next = $("[data-slide-next]", root);
      let i = 0;
      let timer = null;
      const delay = Number(root.dataset.slideshow) || 5500;
      const show = (n) => {
        i = (n + slides.length) % slides.length;
        slides.forEach((s, k) => s.classList.toggle("is-active", k === i));
        if (counter)
          counter.textContent = `${String(i + 1).padStart(2, "0")} — ${String(
            slides.length
          ).padStart(2, "0")}`;
      };
      const start = () => {
        if (reduce) return;
        stop();
        timer = setInterval(() => show(i + 1), delay);
      };
      const stop = () => timer && clearInterval(timer);
      prev?.addEventListener("click", () => {
        show(i - 1);
        start();
      });
      next?.addEventListener("click", () => {
        show(i + 1);
        start();
      });
      root.addEventListener("mouseenter", stop);
      root.addEventListener("mouseleave", start);
      show(0);
      start();
    });
  });

  /* ---------- Count-up for [data-count-to] --------------------------------- */
  safe("count", () => {
    const els = $$("[data-count-to]");
    if (!els.length || reduce || !("IntersectionObserver" in window)) {
      els.forEach((el) => (el.textContent = el.dataset.countTo + (el.dataset.suffix || "")));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const el = en.target;
        io.unobserve(el);
        const to = parseFloat(el.dataset.countTo);
        const suffix = el.dataset.suffix || "";
        const dec = (el.dataset.countTo.split(".")[1] || "").length;
        const t0 = performance.now();
        const dur = 1400;
        const tick = (t) => {
          const p = Math.min((t - t0) / dur, 1);
          const e = 1 - Math.pow(1 - p, 3);
          el.textContent = (to * e).toFixed(dec) + suffix;
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    }, { threshold: 0.6 });
    els.forEach((el) => io.observe(el));
  });

  /* ---------- Back to top -------------------------------------------------- */
  safe("backtotop", () => {
    $$(".back-to-top, [data-top]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      });
    });
  });

  // Expose a couple of helpers for page scripts
  window.TOL = { waLink, $, $$, safe, reduce, fine };
})();
