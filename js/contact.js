/* =============================================================================
   TALES OF LENS — ENQUIRY PAGE
   No server: on submit we compose the enquiry (numbered details) and hand off
   to the studio's WhatsApp (wa.me). Nothing is stored or claimed as received.
   ========================================================================== */
(() => {
  "use strict";

  const form = document.getElementById("enquiryForm");
  if (!form) return;

  const S = window.SITE || {};
  const statusEl = document.getElementById("enqStatus");
  const submitBtn = form.querySelector(".enq-send");
  let busy = false;

  const val = (name) => {
    const el = form.elements[name];
    return el ? String(el.value || "").trim() : "";
  };

  // [number, label, field-name] — order matches the on-page questions.
  const FIELDS = [
    [1, "Name", "name"],
    [2, "List of all Events", "events"],
    [3, "All Venue / Location", "venues"],
    [4, "All Events Dates", "dates"],
    [5, "All Functions Time", "times"],
    [6, "Approx Guest count", "guests"],
    [7, "Both or single side", "side"],
    [8, "Photography only", "photo_only"],
    [9, "Photo with Videography", "photo_video"],
    [10, "Do you want an album?", "album"],
  ];

  /* ---------- Name is the only required field ------------------------------- */
  const nameEl = form.elements["name"];
  function setNameError(msg) {
    const err = document.getElementById("q-name-err");
    if (err) { err.textContent = msg; err.hidden = false; }
    if (nameEl) { nameEl.setAttribute("aria-invalid", "true"); nameEl.focus(); }
  }
  function clearNameError() {
    const err = document.getElementById("q-name-err");
    if (err) { err.hidden = true; err.textContent = ""; }
    if (nameEl) nameEl.removeAttribute("aria-invalid");
  }
  nameEl && nameEl.addEventListener("input", () => {
    if (nameEl.getAttribute("aria-invalid") === "true") clearNameError();
  });

  /* ---------- Compose the enquiry in the studio's numbered format ----------- */
  function composeMessage() {
    const lines = ["Wedding photography / videography enquiry — Tales of Lens", ""];
    FIELDS.forEach(([n, label, name]) => {
      const v = val(name);
      if (v) lines.push(`${n}. ${label} : ${v}`);
    });
    return lines.join("\n");
  }

  function showStatus(html, isError) {
    if (!statusEl) return;
    statusEl.innerHTML = html;
    statusEl.hidden = false;
    statusEl.classList.toggle("enq-status--error", !!isError);
  }
  const waNumber = () => (S.whatsapp || S.phone || "").toString().replace(/\D/g, "");

  /* ---------- Submit -------------------------------------------------------- */
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (busy) return;
    try {
      if (val("company")) return; // honeypot — bots only

      clearNameError();
      if (!val("name")) {
        setNameError("Please add your name.");
        showStatus("<strong>Just your name, please</strong>Add your name above so we know who we're speaking with.", true);
        return;
      }

      const num = waNumber();
      if (!num) {
        showStatus("<strong>Let's connect directly</strong>Please message us on WhatsApp at +91 73567 78373.", true);
        return;
      }

      busy = true;
      submitBtn && submitBtn.setAttribute("aria-disabled", "true");

      const url = `https://wa.me/${num}?text=${encodeURIComponent(composeMessage())}`;
      let win = null;
      try { win = window.open(url, "_blank", "noopener"); } catch (_) { win = null; }

      if (win) {
        showStatus(
          "<strong>Opening WhatsApp with your details&hellip;</strong>" +
          `If it didn't open, <a href="${url}" target="_blank" rel="noopener">open the chat here</a>.`
        );
      } else {
        showStatus(
          "<strong>One tap to send</strong>" +
          `<a href="${url}" target="_blank" rel="noopener">Open WhatsApp with your details</a>.`
        );
      }

      setTimeout(() => {
        busy = false;
        submitBtn && submitBtn.removeAttribute("aria-disabled");
      }, 1500);
    } catch (err) {
      busy = false;
      submitBtn && submitBtn.removeAttribute("aria-disabled");
      showStatus("<strong>Something went wrong</strong>Please message us on WhatsApp at +91 73567 78373.", true);
      console.error("[tol:contact]", err);
    }
  });
})();
