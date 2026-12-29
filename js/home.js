/* =============================================================================
   TALES OF LENS — HOME PAGE JS
   (a) Services hover -> pinned preview image swap (desktop, fine pointer).
   (b) Render + prev/next the testimonials from window.SITE.
   core.js already handles slideshow, reveals, lightbox, count-up, etc.
   Everything is wrapped so one failure can't break the other.
   ========================================================================== */
(() => {
  "use strict";
  const S = (window.SITE || {});
  const fine =
    window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));

  function safe(name, fn) {
    try {
      fn();
    } catch (e) {
      console.error("[tol-home:" + name + "]", e);
    }
  }

  /* ---------- Services hover preview (desktop only) ----------------------- */
  safe("services", () => {
    const list = $("[data-services]");
    const preview = $("[data-service-preview]");
    if (!list || !preview || !(fine && window.innerWidth > 900)) return;

    const rows = $$(".service-row", list);
    const show = (src) => {
      if (!src || preview.getAttribute("src") === src) {
        preview.classList.add("is-shown");
        return;
      }
      preview.classList.remove("is-shown");
      const img = new Image();
      img.onload = () => {
        preview.src = src;
        requestAnimationFrame(() => preview.classList.add("is-shown"));
      };
      img.src = src;
    };

    // Prime the first image
    const first = rows[0] && rows[0].dataset.serviceImg;
    if (first) show(first);

    rows.forEach((row) => {
      const src = row.dataset.serviceImg;
      row.addEventListener("mouseenter", () => show(src));
      row.addEventListener("focusin", () => show(src));
    });
  });

  /* ---------- Testimonials carousel -------------------------------------- */
  safe("testimonials", () => {
    const section = $("#testimonials");
    if (!section) return;

    const items = Array.isArray(S.testimonials) ? S.testimonials : [];
    if (!S.showTestimonials || items.length === 0) {
      section.remove();
      return;
    }

    const quoteEl = $("[data-tm-quote]", section);
    const namesEl = $("[data-tm-names]", section);
    const placeEl = $("[data-tm-place]", section);
    const countEl = $("[data-tm-count]", section);
    const prevBtn = $("[data-tm-prev]", section);
    const nextBtn = $("[data-tm-next]", section);
    const nav = $(".testimonials__nav", section);

    let i = 0;
    const render = () => {
      const t = items[i] || {};
      if (quoteEl) quoteEl.textContent = t.quote || "";
      if (namesEl) namesEl.textContent = t.names || "";
      if (placeEl) placeEl.textContent = t.place || "";
      if (countEl)
        countEl.textContent =
          String(i + 1).padStart(2, "0") + " / " + String(items.length).padStart(2, "0");
    };

    // Reveal the section (it ships hidden so empty state never flashes)
    section.hidden = false;
    render();

    // Single testimonial -> no need for nav controls
    if (items.length < 2 && nav) {
      nav.style.display = "none";
      return;
    }
    const go = (d) => {
      i = (i + d + items.length) % items.length;
      render();
    };
    prevBtn && prevBtn.addEventListener("click", () => go(-1));
    nextBtn && nextBtn.addEventListener("click", () => go(1));
  });
})();
