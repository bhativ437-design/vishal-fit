# Personall Fitness — SEO Documentation

**Last Updated:** 2026-12-28

---

## 1. Indexable Public Surface vs. Private App Routes
- **Public Entry Points:** `public/landing.html` (static semantic HTML for crawlers), `#/site`, `#/tools`, `#/learn`, and `#/waitlist`.
- **Private Route Protection (`public/robots.txt`):** Disallows crawling of `/vishal-fit/#/app`, `/vishal-fit/#/workout`, `/vishal-fit/#/progress`, and `/vishal-fit/#/profile` so private user records are never indexed.
- **Sitemap (`public/sitemap.xml`):** Lists `landing.html`, `#/site`, `#/tools`, and `#/learn`.
- **Structured Data (`public/landing.html`):** Uses `SoftwareApplication` JSON-LD with `price: "0"` and **no fabricated review ratings or download counts**.
- **Metadata:** Canonical URL (`https://bhativ437-design.github.io/vishal-fit/landing.html`), accurate `<title>`, `<meta name="description">`, and OpenGraph tags referencing actual product screenshots in `public/screenshots/`.
