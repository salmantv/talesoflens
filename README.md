# Tales of Lens — Luxury Wedding Photography & Films

A hand-crafted, static, cinematic marketing site for **Tales of Lens**, a
fine-art wedding photography & film studio based in Kerala, India, led by
**Habeeb Rahman**.

No build step, no framework, no backend — plain, fast, maintainable
**HTML + CSS + JavaScript** that deploys to GitHub Pages (or any static host).
Fine-art editorial design · quiet luxury · teal + champagne + ivory ·
Cormorant Garamond + Inter.

---

## Pages

| File | Page |
|------|------|
| `index.html` | Home — cinematic hero, philosophy, selected stories, films, services, about, destinations, process, testimonials, final CTA |
| `portfolio.html` | Editorial gallery with category filtering + full-screen lightbox |
| `about.html` | Studio & founder story, philosophy, FAQ |
| `services.html` | Services + curated collections (pricing shared on enquiry) |
| `contact.html` | Enquiry form (submits via WhatsApp) + direct contact |
| `privacy.html` | Privacy policy (template — review before publishing) |
| `404.html` | Custom not-found page |

## Project structure

```
talesoflens/
├─ index.html, portfolio.html, about.html, services.html,
│  contact.html, privacy.html, 404.html
├─ css/
│  ├─ tokens.css      ← design system: colours, type, buttons, reveal utilities
│  ├─ layout.css      ← header, mobile menu, footer, intro, WhatsApp float, lightbox
│  └─ home/portfolio/about/services/contact/misc.css   ← per-page styles
├─ js/
│  ├─ core.js         ← shared behaviour (loaded everywhere)
│  └─ home/portfolio/contact.js   ← per-page behaviour
├─ data/
│  └─ site.js         ← ⭐ single source of truth for business details + testimonials
├─ assets/            ← favicon.svg, monogram.svg
├─ images/            ← the 12 photographs
├─ sitemap.xml, robots.txt, .nojekyll
```

---

## Run locally

Any static server works — pick one:

```bash
# Python 3
python3 -m http.server 8099

# or Node
npx serve .
```

Then open <http://localhost:8099>.

## Deploy (GitHub Pages)

The repo is already set up for GitHub Pages at
`https://salmantv.github.io/talesoflens/`.

1. Push to the `main` branch (this work is on `redesign/luxury-2026` — merge it in).
2. In **Settings → Pages**, set the source to `main` / root.
3. Done. `.nojekyll` is included so every file is served as-is.

Using a custom domain (e.g. `talesoflens.in`)? Add a `CNAME` file containing the
domain, and update the absolute URLs in `data/site.js` (`baseUrl`) and the
`canonical` / `og:url` / sitemap entries.

---

## Editing content

**Business details, contact channels and testimonials** live in
[`data/site.js`](data/site.js) — edit values there and they update across the site
(wherever `[data-wa]`, `[data-tel]`, `[data-ig]`, `[data-year]`, `[data-site=...]`
appear). Phone, WhatsApp, Instagram, and the testimonials array are all here.

**Replacing photographs:** drop new files into `images/` and point the `src`
(and `data-full` for gallery items) at them. Keep portrait (~4:5) crops for the
best fit, give each image accurate `alt` text, and keep file sizes reasonable
(ideally < 300 KB; export as optimized JPG or WebP).

**Adding a wedding to the portfolio:** in `portfolio.html`, copy a gallery
`<button data-full="images/..." data-caption="..." data-category="couples|bridal|reception">`
block and update the image + caption. The filter + lightbox pick it up automatically.

---

## ⚠️ Before you go live — honesty checklist

This site was built to **not fabricate** anything. Please action these:

- [ ] **Testimonials are SAMPLE.** `data/site.js → testimonials[]` contains clearly
      marked placeholder quotes. Replace them with genuine, client-approved reviews,
      or set `showTestimonials: false` to hide the section.
- [ ] **The enquiry form has no server.** It composes the enquiry into a WhatsApp
      message and opens `wa.me` — it never shows a fake "received" confirmation.
      To collect enquiries by email instead, wire the form to a service like
      **Formspree** / **Web3Forms** (set the form `action` + method) or add a small
      serverless function, then update `js/contact.js`.
- [ ] **Add a studio email** in `data/site.js` (`email`) if you want an email option.
- [ ] **Films link to Instagram.** The home "Films" section links to
      `@talesoflens.in`. To embed real films, replace that link with your hosted
      video / YouTube embeds.
- [ ] **Published figures** (223+ weddings, 24.9K following) are carried over from
      your existing live site — confirm they're current.
- [ ] **Privacy policy** is a starting template — review it for your requirements.
- [ ] **Analytics** (GA4 / Meta Pixel) are intentionally not included. Add your
      snippet to the `<head>` if/when you want tracking, with appropriate consent.

---

## Design system quick reference

- **Colours** (`css/tokens.css`): `--ivory` ground, `--ink` text,
  `--teal` / `--teal-night` (cinematic dark), `--gold` (champagne accent, sparing).
- **Type:** Cormorant Garamond (display) + Inter (labels/body), via Google Fonts.
- **Animation:** scroll reveals, image-mask reveals, hero crossfade + Ken-Burns,
  magnetic buttons, intro loader (home, once per session) — all in `js/core.js`,
  all **`prefers-reduced-motion` aware**.

## Accessibility & performance

Semantic landmarks, one `<h1>` per page, labelled controls, keyboard-navigable
lightbox, visible focus, reduced-motion support. Images are lazy-loaded below the
fold; the hero's first image is priority-loaded. For best Lighthouse scores,
pre-compress the photographs and consider serving WebP/AVIF.

---

_Built as a bespoke luxury experience. Photography © Tales of Lens / Habeeb Rahman._
