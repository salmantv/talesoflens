/* =============================================================================
   TALES OF LENS — CONTACT / ENQUIRY PAGE
   Client-side validation + honest WhatsApp hand-off.
   There is NO server: on valid submit we compose a readable WhatsApp message
   from the field values and open wa.me (the studio's real channel). We never
   claim the enquiry was received or stored.
   ========================================================================== */
(() => {
  "use strict";

  const form = document.getElementById("enquiryForm");
  if (!form) return;

  const S = window.SITE || {};
  const statusEl = document.getElementById("enqStatus");
  const submitBtn = form.querySelector(".enq-send");
  let busy = false;

  /* ---------- Small helpers ------------------------------------------------- */
  const val = (name) => {
    const el = form.elements[name];
    return el ? String(el.value || "").trim() : "";
  };
  const checkedValues = (name) =>
    Array.from(form.querySelectorAll(`input[name="${name}"]:checked`)).map(
      (el) => el.value
    );

  const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  // At least 7 digits; allow +, spaces, dashes, parentheses.
  const phoneOk = (v) => {
    if (!/^[+\d][\d\s\-()]*$/.test(v)) return false;
    return (v.match(/\d/g) || []).length >= 7;
  };

  /* ---------- Field-level error plumbing ------------------------------------ */
  function setError(fieldName, errId, message) {
    const input = form.elements[fieldName];
    const err = document.getElementById(errId);
    if (!input || !err) return;
    err.textContent = message;
    err.hidden = false;
    input.setAttribute("aria-invalid", "true");
    const described = (input.getAttribute("aria-describedby") || "")
      .split(/\s+/)
      .filter(Boolean);
    if (!described.includes(errId)) described.push(errId);
    input.setAttribute("aria-describedby", described.join(" "));
  }

  function clearError(fieldName, errId) {
    const input = form.elements[fieldName];
    const err = document.getElementById(errId);
    if (err) {
      err.hidden = true;
      err.textContent = "";
    }
    if (input) {
      input.removeAttribute("aria-invalid");
      const described = (input.getAttribute("aria-describedby") || "")
        .split(/\s+/)
        .filter((id) => id && id !== errId);
      if (described.length) input.setAttribute("aria-describedby", described.join(" "));
      else input.removeAttribute("aria-describedby");
    }
  }

  // Clear a field's error as soon as the user starts fixing it.
  const liveClear = [
    ["name", "enq-name-err"],
    ["email", "enq-email-err"],
    ["phone", "enq-phone-err"],
  ];
  liveClear.forEach(([field, errId]) => {
    const el = form.elements[field];
    el &&
      el.addEventListener("input", () => {
        if (el.getAttribute("aria-invalid") === "true") clearError(field, errId);
      });
  });
  const consentEl = form.elements["consent"];
  consentEl &&
    consentEl.addEventListener("change", () => {
      if (consentEl.checked) clearConsentError();
    });

  function clearConsentError() {
    const err = document.getElementById("enq-consent-err");
    const label = consentEl?.closest(".enq-check--consent");
    if (err) {
      err.hidden = true;
      err.textContent = "";
    }
    if (consentEl) consentEl.removeAttribute("aria-invalid");
    if (label) label.removeAttribute("data-invalid");
  }
  function setConsentError(message) {
    const err = document.getElementById("enq-consent-err");
    const label = consentEl?.closest(".enq-check--consent");
    if (err) {
      err.textContent = message;
      err.hidden = false;
    }
    if (consentEl) consentEl.setAttribute("aria-invalid", "true");
    if (label) label.setAttribute("data-invalid", "true");
  }

  /* ---------- Validation ---------------------------------------------------- */
  function validate() {
    const errors = []; // { focus: element }

    // Name
    clearError("name", "enq-name-err");
    if (!val("name")) {
      setError("name", "enq-name-err", "Please tell us your name.");
      errors.push(form.elements["name"]);
    }

    // Email
    clearError("email", "enq-email-err");
    const email = val("email");
    if (!email) {
      setError("email", "enq-email-err", "Please add an email so we can reply.");
      errors.push(form.elements["email"]);
    } else if (!emailOk(email)) {
      setError("email", "enq-email-err", "That email doesn't look quite right.");
      errors.push(form.elements["email"]);
    }

    // Phone
    clearError("phone", "enq-phone-err");
    const phone = val("phone");
    if (!phone) {
      setError("phone", "enq-phone-err", "A phone number helps us reach you.");
      errors.push(form.elements["phone"]);
    } else if (!phoneOk(phone)) {
      setError("phone", "enq-phone-err", "Please enter a valid phone number.");
      errors.push(form.elements["phone"]);
    }

    // Consent
    clearConsentError();
    if (!consentEl || !consentEl.checked) {
      setConsentError("Please agree to be contacted so we can reply.");
      errors.push(consentEl);
    }

    if (errors.length && errors[0] && typeof errors[0].focus === "function") {
      errors[0].focus();
    }
    return errors.length === 0;
  }

  /* ---------- Compose a readable WhatsApp message --------------------------- */
  function composeMessage() {
    const lines = [];
    lines.push("New wedding enquiry — Tales of Lens");
    lines.push("");

    const add = (label, value) => {
      if (value) lines.push(`${label}: ${value}`);
    };

    add("Name", val("name"));
    add("Partner", val("partner"));
    add("Email", val("email"));
    add("Phone", val("phone"));
    add("WhatsApp", val("whatsapp"));

    const flexible = form.elements["flexible"] && form.elements["flexible"].checked;
    const date = val("date");
    if (date && flexible) add("Wedding date", `${date} (dates are flexible)`);
    else if (date) add("Wedding date", date);
    else if (flexible) add("Wedding date", "Flexible");

    add("Location", val("location"));
    add("Venue", val("venue"));
    add("Events", val("events"));
    add("Guests", val("guests"));

    const services = checkedValues("services");
    if (services.length) add("Services", services.join(", "));

    add("Budget", val("budget"));
    add("Found us via", val("source"));

    const message = val("message");
    if (message) {
      lines.push("");
      lines.push("About the wedding:");
      lines.push(message);
    }

    return lines.join("\n");
  }

  /* ---------- Status messaging ---------------------------------------------- */
  function showStatus(html, isError) {
    if (!statusEl) return;
    statusEl.innerHTML = html;
    statusEl.hidden = false;
    statusEl.classList.toggle("enq-status--error", !!isError);
  }

  function waNumber() {
    // Prefer SITE.whatsapp; fall back to a digit-stripped phone.
    const n = (S.whatsapp || S.phone || "").toString().replace(/\D/g, "");
    return n;
  }

  /* ---------- Submit -------------------------------------------------------- */
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (busy) return;

    try {
      // Honeypot: real users never fill this hidden field.
      if (val("company")) {
        // Silently succeed-looking no-op for bots.
        return;
      }

      if (!validate()) {
        showStatus(
          "<strong>Just a couple of details to fix</strong>Please check the highlighted fields above and try again.",
          true
        );
        return;
      }

      const num = waNumber();
      if (!num) {
        // No channel configured — point people to the direct contact section.
        showStatus(
          "<strong>Let's connect directly</strong>Please message or call us using the contact details below &mdash; we'd love to hear about your wedding.",
          true
        );
        return;
      }

      busy = true;
      submitBtn && submitBtn.setAttribute("aria-disabled", "true");

      const text = composeMessage();
      const url = `https://wa.me/${num}?text=${encodeURIComponent(text)}`;

      let win = null;
      try {
        win = window.open(url, "_blank", "noopener");
      } catch (_) {
        win = null;
      }

      if (win) {
        showStatus(
          "<strong>Opening WhatsApp with your details&hellip;</strong>" +
            "If it didn't open, you can " +
            `<a href="${url}" target="_blank" rel="noopener">open the chat here</a> ` +
            "or message and call us directly below."
        );
      } else {
        // Pop-up blocked — give an explicit link to tap.
        showStatus(
          "<strong>Almost there &mdash; one tap to send</strong>" +
            `<a href="${url}" target="_blank" rel="noopener">Open WhatsApp with your details</a>. ` +
            "If it still doesn't open, message or call us directly below."
        );
      }

      // Allow another attempt shortly (e.g. if the tab was blocked).
      setTimeout(() => {
        busy = false;
        submitBtn && submitBtn.removeAttribute("aria-disabled");
      }, 1500);
    } catch (err) {
      busy = false;
      submitBtn && submitBtn.removeAttribute("aria-disabled");
      showStatus(
        "<strong>Something went wrong on our end</strong>Please message or call us directly using the contact details below &mdash; we'll be glad to help.",
        true
      );
      // eslint-disable-next-line no-console
      console.error("[tol:contact]", err);
    }
  });
})();
