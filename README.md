# Bayt Al Qahwa — بيت القهوة

[![Live Website](https://img.shields.io/badge/%E2%96%B6%20Live%20Website-Open%20Online-D99B38?style=for-the-badge)](https://osama-alzahrani-uqu.github.io/bayt-al-qahwa/)
[![HTML5](https://img.shields.io/badge/HTML5-Semantic-E34F26?style=for-the-badge&logo=html5&logoColor=white)](index.html)
[![CSS3](https://img.shields.io/badge/CSS3-Dark%20%26%20Light-1572B6?style=for-the-badge&logo=css3&logoColor=white)](css/style.css)
[![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla%20ES6%2B-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](js/main.js)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero-34D399?style=for-the-badge)](#project-structure)

> ### [Launch Live Website — Bayt Al Qahwa](https://osama-alzahrani-uqu.github.io/bayt-al-qahwa/)
> Click the link above to open and run the full interactive website directly in your browser — **no installation or setup required**.

A multi-page specialty coffee house website built with semantic HTML5, modern CSS3 (dual dark/light themes, glassmorphic navigation, view transitions, and responsive layouts), self-hosted Arabic & Latin typography, custom SVG artwork, and zero-dependency Vanilla JavaScript.

---

## Pages

| Page | File | Highlights |
| :--- | :--- | :--- |
| **Home** | [`index.html`](index.html) | Hero showcase, signature favourites, opening hours, and story links |
| **Menu** | [`menu.html`](menu.html) | Category filter pills (`All`, `Hot drinks`, `Cold drinks`, `Sweets`) and live search |
| **Specials** | [`specials.html`](specials.html) | Dynamic highlighting of today's special offer based on the current day |
| **Gallery** | [`gallery.html`](gallery.html) | Photo grid with accessible `<dialog>` lightbox modal and keyboard support |
| **Events** | [`events.html`](events.html) | Event schedule table and expandable workshop details |
| **About** | [`about.html`](about.html) | Brand story, values, and coffee bean origin table |
| **Team** | [`team.html`](team.html) | Baristas, bakers, and website contributors |
| **Order** | [`order.html`](order.html) | Live pickup total calculator, size/shot options, and client-side form validation |
| **Contact** | [`contact.html`](contact.html) | Validated message form with character counter and location details |
| **FAQ** | [`faq.html`](faq.html) | Real-time question search and accessible disclosure accordions |

---

## Features

- **Dual Theme Engine** — Dark mode by default with persistent light/dark switching (`localStorage`) and View Transitions circular reveal.
- **Interactive UI** — Category filtering, real-time search on Menu & FAQ, daily specials detection, and live pickup order calculation.
- **Form Validation & Accessibility** — Semantic landmarks, skip links, ARIA live regions, inline field validation, and keyboard navigation.
- **Motion & Effects Layer** — Additive `luxe.js` + `luxe.css` providing preloader choreography, ambient canvas motes, sliding nav pills, spotlight cards, and reduced-motion support.
- **Self-Hosted Assets** — Bundled `.woff2` fonts (`Fraunces`, `IBM Plex Sans Arabic`, `Aref Ruqaa`) and custom `.svg` illustrations with zero external runtime requests.

---

## Project Structure

```text
bayt-al-qahwa/
├── index.html
├── menu.html
├── specials.html
├── gallery.html
├── events.html
├── about.html
├── team.html
├── order.html
├── contact.html
├── faq.html
├── css/
│   ├── style.css
│   └── luxe.css
├── js/
│   ├── main.js
│   └── luxe.js
├── images/
│   └── *.svg
├── fonts/
│   └── *.woff2
└── .github/
    └── workflows/
        └── pages.yml
```

---

## Run Locally

Open [`index.html`](index.html) directly in a browser, or serve locally with Python:

```bash
python -m http.server 8080
```

Then visit `http://localhost:8080`.

---

## Project Team

| Member | Pages |
| :--- | :--- |
| أسامة احمد ابراهيم الزهراني | Home, About |
| البراء بندر ابن عبدالرحمن خان | Menu, Specials |
| اسامه حاتم عبدالحميد فقيره | Gallery, Events |
| معاذ عمرو بن فايز الحربي | Order, Contact |
| ثامر محمد بن سعيد الغامدى | Team, FAQ |
