/* =============================================================================
   TALES OF LENS — CENTRAL SITE CONFIGURATION
   -----------------------------------------------------------------------------
   This is the single source of truth for business details, contact channels,
   services and the content that is injected by JavaScript. Edit values here to
   update them across the whole site. Nothing below is fabricated — replace the
   SAMPLE testimonials with real, client-approved reviews before going live.
   ========================================================================== */
window.SITE = {
  name: "Tales of Lens",
  tagline: "Timeless Stories, Beautifully Told.",
  founder: "Habeeb Rahman",
  founderRole: "Founder & Lead Photographer",
  location: "Kerala, India",
  serviceArea: "Kerala & across India",
  baseUrl: "https://salmantv.github.io/talesoflens",

  // ---- Contact channels (all real / business-provided) --------------------
  phone: "+917356778373",
  phoneDisplay: "+91 73567 78373",
  whatsapp: "917356778373",
  whatsappText:
    "Hi Tales of Lens, I'd love to know more about your wedding photography & films.",
  email: "", // add a studio email if available, e.g. "hello@talesoflens.in"
  instagram: "https://instagram.com/talesoflens.in",
  instagramHandle: "@talesoflens.in",
  youtube: "", // add channel URL when available
  facebook: "",

  // ---- Business figures already published on the live site ----------------
  stats: [
    { value: "223+", label: "Weddings told" },
    { value: "24.9K", label: "Following our work" },
    { value: "Kerala", label: "& beyond" },
  ],

  // ---- Services (real) ----------------------------------------------------
  services: [
    "Wedding Day Coverage",
    "Wedding Cinematography",
    "Pre-Wedding Sessions",
    "Engagement & Nikah",
    "Bridal Portraits",
    "Destination Weddings",
  ],

  // ---- Testimonials -------------------------------------------------------
  // SAMPLE CONTENT — these are placeholders written to show the layout.
  // Replace every entry with a genuine, client-approved review before launch,
  // or set showTestimonials to false to hide the section.
  showTestimonials: true,
  testimonials: [
    {
      sample: true,
      quote:
        "He didn't just take photographs — he remembered our wedding for us. Every time we open the gallery we're back in that moment.",
      names: "Sample Couple",
      place: "Malappuram, Kerala",
    },
    {
      sample: true,
      quote:
        "The film felt like a memory, not a recording. Our families across three countries cried watching it.",
      names: "Sample Couple",
      place: "Kochi, Kerala",
    },
  ],
};
