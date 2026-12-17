# SEO Action Plan: The Sweet Home Co.

From the audit of 17 December 2026 (score **55/100**). Full details are in `FULL-AUDIT-REPORT.md`.

Who does each item: 🛠 = code change · ✍️ = content or Sanity editing · 🏢 = business decision or account.

## 🔴 Critical: fix immediately

| # | Issue | Fix | Who |
|---|---|---|---|
| 1 | The Catalan Encamp listing returns 404 (linked from the homepage and the sitemap) | Rename its slugs to lowercase with no trailing "." in all languages. Also make the router robust: only treat real file extensions as files in `proxy.ts`. Add redirects from the old URLs. | 🛠 ✍️ |
| 2 | 16 demo (fake) listing pages are indexable | Stop serving `DEMO_LISTINGS` on public routes, the sitemap and the similar-properties fallback once real listings exist. Return 404 for demo slugs. | 🛠 |
| 3 | The blog serves untranslated Catalan on `/es`, `/fr` and `/en` | Translate the 3 articles. Until then, emit hreflang only for languages that really exist, and `noindex` or canonicalise the untranslated copies to the Catalan original. | 🛠 ✍️ |
| 4 | The site is on `*.vercel.app` | Connect the brand domain (e.g. `thesweethomeco.ad`) in Vercel, set it as the site URL, and 301 from vercel.app. Do this **before** investing in links or Google Business Profile. | 🏢 🛠 |

## 🟠 High: within 1 week

| # | Issue | Fix | Who |
|---|---|---|---|
| 5 | FCP/LCP of 6.2 s: every page starts at `opacity:0` | Remove the page-level fade in `PageTransition.tsx` (or animate only transform). Render the hero H1 and image visible on the server. | 🛠 |
| 6 | Hydration error #418 on the live homepage | Find the server/client mismatch (likely price or number formatting) and format it identically on both sides. | 🛠 |
| 7 | Broken listing meta descriptions (`null`, `undefined m²`, English "bed/bath") | Build them from translated strings and skip missing fields, aiming for 140–160 characters, e.g. "Casa de 4 habitacions i 200 m² a Les Salines, Ordino. Jardí, vistes a la muntanya…" | 🛠 |
| 8 | Placeholder NAP (address and phone) in the schema and footer, which conflicts with the privacy policy | Confirm the real address, phone and registration number, then update the footer, schema, legal notice and privacy policy consistently. | 🏢 ✍️ |
| 9 | The `/listings` grid is missing from the server HTML | Read the filters from `searchParams` in the page (server) and pass them down, or render the unfiltered grid as the Suspense fallback. Then every property link is in the HTML. | 🛠 |
| 10 | Listing titles and descriptions are in the wrong language (English text on Catalan pages, "venta" in Catalan) | Fill in the translated title, description and slug for every property in Sanity. | ✍️ |

## 🟡 Medium: within 1 month

| # | Issue | Fix | Who |
|---|---|---|---|
| 11 | Titles are too long (home 77–85, blog 83–98 characters) | Keep them to 60 characters or fewer, e.g. "Immobiliària a Andorra: pisos i cases \| Sweet Home". | 🛠 ✍️ |
| 12 | No location landing pages | Create a page per parish (7) plus Grandvalira/Vallnord: an intro, market facts, filtered listings, FAQs, and `Place`/`RealEstateListing` schema. | 🛠 ✍️ |
| 13 | Thin guides (~290 words) | Expand each to 1,200+ words with cost and tax tables, sourced figures, question-style H2s and a named author. | ✍️ |
| 14 | Weak E-E-A-T | Add a team section with names, photos, experience and registration numbers. Add an author on articles (`Person` schema). | ✍️ 🛠 |
| 15 | Schema gaps | RealEstateAgent: add `logo`, `image`, `geo`, `openingHours`, `sameAs` (Google Business Profile, Instagram, portals). Add `WebSite` on the homepage. Article: add `author` and `inLanguage`. Fix the listing `addressRegion`. | 🛠 |
| 16 | Google Business Profile | Create or verify it with the same NAP, link it from Contact (a map embed) and from `sameAs`, and start collecting reviews. | 🏢 |
| 17 | Stock OG image and hero | Use a real property or branded image (1200×630) for the homepage OG image and hero. | ✍️ |
| 18 | Slug hygiene | Lowercase, no punctuation, localised slugs for every property. Add a slug validation rule in the Sanity schema to prevent repeats. | 🛠 |

## 🟢 Low: backlog

| # | Issue | Fix |
|---|---|---|
| 19 | No `llms.txt` | Add `/llms.txt` summarising the agency, services, areas and key pages. |
| 20 | Fonts are 153 KB | Drop unused weights. Load Playfair only where quotes are shown. |
| 21 | Security headers | `poweredByHeader: false`. Add `X-Content-Type-Options`, `Referrer-Policy` and `Permissions-Policy`. |
| 22 | The sitemap `lastmod` is the build time | Use each document's `_updatedAt` from Sanity. |
| 23 | Thin `/blog` index and About page | Add intro copy and category structure. Expand About with the agency's story and credentials. |

---

**Suggested order:** first 1, 2, 5, 6, 7 and 9 (all code changes, about a day's work). Then 4 and 8, which need business decisions. Then the content work: 3, 10, 12 and 13.
