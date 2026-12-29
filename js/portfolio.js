/* =============================================================================
   TALES OF LENS — PORTFOLIO PAGE JS
   Filter tabs (role=tablist) → show/hide gallery items by data-category with a
   smooth fade/scale and a re-run stagger. The shared lightbox in core.js only
   collects VISIBLE [data-full] triggers, so filtering stays in sync with the
   lightbox prev/next order automatically. Fully isolated in try/catch.
   ========================================================================== */
(() => {
  "use strict";
  try {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tablist = document.querySelector(".pf-filter[role='tablist']");
    const grid = document.getElementById("galleryGrid");
    if (!tablist || !grid) return;

    const tabs = Array.from(tablist.querySelectorAll(".pf-tab"));
    const items = Array.from(grid.querySelectorAll(".pf-item"));
    const empty = document.querySelector(".pf-empty");
    let hideTimers = new WeakMap();

    const matches = (item, cat) =>
      cat === "all" || item.dataset.category === cat;

    function applyFilter(cat) {
      let visible = 0;
      items.forEach((item, i) => {
        // Clear any pending hide so rapid tab switches don't strand an item.
        const t = hideTimers.get(item);
        if (t) {
          clearTimeout(t);
          hideTimers.delete(item);
        }

        if (matches(item, cat)) {
          visible++;
          // Gentle re-stagger as items fade back in (separate var from the
          // one-time image-mask reveal delay so they never collide).
          item.style.setProperty("--pf-delay", (visible % 8) * 40 + "ms");
          item.hidden = false;
          if (reduce) {
            item.classList.remove("is-hidden");
          } else {
            // Ensure the browser registers the hidden->shown transition.
            requestAnimationFrame(() =>
              requestAnimationFrame(() => item.classList.remove("is-hidden"))
            );
          }
        } else {
          item.classList.add("is-hidden");
          if (reduce) {
            item.hidden = true;
          } else {
            const timer = setTimeout(() => {
              item.hidden = true;
              hideTimers.delete(item);
            }, 420);
            hideTimers.set(item, timer);
          }
        }
      });
      if (empty) empty.hidden = visible !== 0;
    }

    function selectTab(tab, focus) {
      tabs.forEach((t) => {
        const on = t === tab;
        t.classList.toggle("is-active", on);
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
      });
      if (focus) tab.focus();
      applyFilter(tab.dataset.filter || "all");
    }

    // Click / activate
    tabs.forEach((tab) => {
      tab.addEventListener("click", () => selectTab(tab, false));
    });

    // Keyboard: arrow keys move + activate (roving tabindex); Home/End jump.
    tablist.addEventListener("keydown", (e) => {
      const current = tabs.indexOf(document.activeElement);
      if (current === -1) return;
      let next = -1;
      switch (e.key) {
        case "ArrowRight":
        case "ArrowDown":
          next = (current + 1) % tabs.length;
          break;
        case "ArrowLeft":
        case "ArrowUp":
          next = (current - 1 + tabs.length) % tabs.length;
          break;
        case "Home":
          next = 0;
          break;
        case "End":
          next = tabs.length - 1;
          break;
        default:
          return;
      }
      e.preventDefault();
      selectTab(tabs[next], true);
    });

    // Initial state honours whichever tab is marked active in the markup.
    const initial = tabs.find((t) => t.classList.contains("is-active")) || tabs[0];
    if (initial) selectTab(initial, false);
  } catch (e) {
    console.error("[tol:portfolio]", e);
  }
})();
