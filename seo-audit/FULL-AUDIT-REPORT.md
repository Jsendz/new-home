# SEO Audit: The Sweet Home Co.

**Site:** https://new-home-one-topaz.vercel.app/
**Date:** 17 December 2026
**Scope:** 80 URLs crawled (every page reachable from the homepage and the sitemap, in all 4 languages).
**Method:** live crawl of the production site, inspection of the raw HTML and structured data, Core Web Vitals measured in a browser at mobile size, and checks against the source code.

> Google's PageSpeed API had used up its daily free quota, so there are no Lighthouse lab scores. Performance numbers come from browser measurements instead.

---

## Executive summary

### SEO Health Score: **55 / 100**

| Category | Weight | Score | Weighted |
|---|---|---|---|
| Technical SEO | 22% | 62 | 13.6 |
| Content quality | 23% | 45 | 10.4 |
| On-page SEO | 20% | 55 | 11.0 |
| Schema / structured data | 10% | 70 | 7.0 |
| Performance (CWV) | 10% | 50 | 5.0 |
| AI search readiness | 10% | 40 | 4.0 |
| Images | 5% | 85 | 4.3 |
| **Total** | | | **55** |

**Business type detected:** a local real-estate agency (brick-and-mortar plus a service area). It operates across Andorra's 7 parishes, with 4 languages (ca default, es, fr, en).

**The foundations are good:**
- Every page has exactly one H1, a self-referencing canonical, `lang` and full hreflang (including `x-default`).
- There is a sitemap with hreflang alternates and a clean robots.txt.
- Structured data is on every page: RealEstateAgent, BreadcrumbList, RealEstateListing and Article.
- HTTPS with HSTS preload, server responses around 300 ms, and zero layout shift.
- Property photos come from a CDN with alt text.

The site's problems are mostly in **content and data quality**: broken text in descriptions, untranslated pages, demo content and placeholder details. There's also one live broken page and one big performance blocker.

### Top 5 critical issues

1. **The Encamp flat's Catalan page is a 404.** It is the first featured property on the homepage and is listed in the sitemap. Its slug ends in a full stop, so the locale router treats it as a file and skips it.
2. **The site lives on `*.vercel.app`.** All canonicals, the sitemap and the schema point at a Vercel subdomain rather than a brand domain (the contact email uses `thesweethomeco.ad`). Any ranking built now would have to be migrated later.
3. **Blog posts aren't translated.** The `/es`, `/fr` and `/en` versions serve the same Catalan article, but hreflang declares them as translations. That gives 9 duplicate pages, and Google may ignore or demote the cluster.
4. **The first paint waits for JavaScript.** A page-wide fade-in wrapper sends every page at `opacity:0`, so the first and largest paint (FCP/LCP) only happen after JS runs. Measured on mobile: 6.2 s.
5. **Fake demo listings are indexable.** Four demo properties (`atic-centre-andorra-la-vella`, `pis-modern-escaldes-engordany`, `xalet-vistes-ordino`, `casa-adossada-la-massana`) are reachable in all 4 languages: 16 indexable pages with invented listings and RealEstateListing/Offer schema.

### Top 5 quick wins

1. Fix the listing meta descriptions, which currently show `— null` and `undefined m²` and use English "bed/bath" on every language.
2. Rename the Encamp slugs: lowercase, no trailing full stop. Add redirects from the old ones.
3. Shorten the homepage and blog `<title>`s to 60 characters or fewer. They currently run 78–98 characters and get truncated in Google.
4. Remove the demo listings from public routes and the sitemap, and from the "similar properties" fallback.
5. Replace the homepage's Unsplash stock OG image with a real branded image.

---

## Technical SEO (62)

### Crawlability and indexability

| Check | Result |
|---|---|
| robots.txt | ✅ Allows all and blocks `/studio`. It points to the sitemap. |
| XML sitemap | ✅ 12 URLs with hreflang alternates. ⚠️ It contains 1 URL that returns 404 (Encamp, Catalan). ⚠️ `lastmod` is the build time for every URL, so it tells Google nothing. ⚠️ The legal pages aren't included (that's fine). |
| HTTP status | 79 pages return 200 and **1 returns 404**: `/listings/Pis-de-3-habitacions-en-venda-a-Encamp.` |
| Canonicals | ✅ Self-referencing everywhere. `?status=for_sale` correctly canonicalises to `/listings`. |
| hreflang | ✅ Complete and reciprocal, with localised slugs for listings. ❌ On blog posts the alternates point at untranslated copies (see Content). |
| Meta robots / X-Robots-Tag | ✅ Nothing blocks indexing. |
| Domain | ❌ `new-home-one-topaz.vercel.app`, not a brand domain. |

**Root cause of the 404:** `proxy.ts` has the matcher `"/((?!_next|api|studio|favicon.ico|.*\\..*).*)"`. Any path containing a full stop is treated as a static file and skips the next-intl middleware. Unprefixed (Catalan) URLs need that middleware to be rewritten to `/ca/...`, so a Catalan slug ending in "." never reaches the page. The `/es/` and `/fr/` versions work only because they're prefixed.

### URL structure
- Slugs mix styles: capitalised with a trailing full stop (`Pis-de-3-habitacions-en-venda-a-Encamp.`), English slugs on Catalan pages (`/listings/house-for-sale-in-la-massana`, `/listings/2-bedroom-flat-for-sale-in-el-tarter`), and some properties have no localised slugs at all.
- Recommendation: lowercase, hyphenated, no punctuation, one slug per language for every property.

### Security headers
- ✅ `strict-transport-security: max-age=63072000; includeSubDomains; preload`
- ⚠️ `x-powered-by: Next.js` is exposed (set `poweredByHeader: false`).
- ⚠️ There is no `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` or CSP. These aren't ranking factors, but best-practice audits flag them.

### JavaScript and rendering
- ❌ The live homepage throws **React hydration error #418**, meaning the server HTML doesn't match the client. React then discards the server HTML and re-renders the page in the browser. It doesn't reproduce locally, so the likely cause is number or date formatting (prices, `toLocaleString`) that differs between Vercel's server and the browser.
- ❌ **The `/listings` grid isn't in the server HTML.** `ListingsGrid` uses `useSearchParams()` inside `<Suspense fallback={null}>`, so the statically rendered page contains no property cards and no links to properties (24 words, 0 listing links). Google can still find listings via the sitemap and the homepage, but AI crawlers and slower render queues see an empty catalogue.

---

## Content quality (45)

### Duplicate content
- ❌ **Blog:** all 3 articles serve identical Catalan content (title, H1 and body) at `/es/…`, `/fr/…` and `/en/…`. That is 9 duplicate URLs declared as translations.
- ❌ **Listing descriptions aren't localised.** The Catalan Ordino page's description (and its schema description) is in English.
- ⚠️ Language mixing inside titles: "Pis de 2 habitacions en **venta** a El Tarter" (Spanish "venta" on a Catalan page), and "House for sale in La Massana" as the Catalan title.

### Thin content

| Page type | Words (main content) | Verdict |
|---|---|---|
| Homepage | 560–630 | OK |
| About | 280–310 | Thin for an E-E-A-T page |
| Contact | 210–240 | OK for its purpose |
| `/listings` (server HTML) | **22–24** | ❌ Empty without JS |
| `/blog` index | 72–83 | Thin |
| Blog articles | **~285–300** | ❌ Thin for "complete guide" topics. Competitive articles run 1,200–2,500 words. |
| Real listings | 98–350 | El Tarter (98) and La Massana (131) are thin |

### E-E-A-T
- ⚠️ No named agents or team with credentials, licence or registration number on About.
- ⚠️ Blog articles have no named author or author bio. The Article schema should carry a real `author`.
- ⚠️ The testimonials can't be verified (no source or review platform).
- ❌ **Placeholder business details:**
  - The schema and footer use "Avinguda Meritxell, 1, AD500" and "+376 800 100", which look like placeholders.
  - The privacy policy names a different address.
  - The legal notice still has placeholders for the registration number and jurisdiction.
  - Inconsistent NAP (name, address, phone) is one of the strongest negative local-SEO signals.
- ❌ **Demo listings** with invented properties undermine trust and could count as misleading content.

---

## On-page SEO (55)

### Title tags
- Homepage: 77–85 characters, e.g. "Immobiliària a Andorra | Pisos i Cases en Venda i Lloguer | The Sweet Home Co." (78). Google truncates around 60.
- Blog posts: 83–98 characters, and the same Catalan title on every language.
- Listings: fine in length (43–65), but the titles aren't translated for some properties.

### Meta descriptions
- ❌ Listing descriptions are generated and broken:
  - `4 bed · 4 bath · undefined m² — null` (La Massana)
  - `2 bed · 2 bath · 85 m² — null` (El Tarter)
  - English "bed/bath" on Catalan, Spanish and French pages.
  - 29–63 characters, far below the useful 120–160.
- The other pages are fine (120–200 characters). The French homepage and the cookie pages run slightly long (199–231).

### Headings
- ✅ Exactly one H1 per page and a logical H2/H3 hierarchy on the homepage.
- ⚠️ The homepage H1, "Troba la teva llar perfecta a Andorra", is generic. Consider working in the main keyword ("Immobiliària a Andorra" / "Pisos i cases en venda a Andorra").

### Internal linking
- ✅ The navbar, footer, featured listings, similar listings and blog previews are all well linked.
- ❌ The `/listings` hub has no links to properties in its HTML (see Technical).
- ⚠️ There are no parish or location landing pages ("Pisos en venda a Escaldes-Engordany", etc.). These are the biggest keyword opportunity for an Andorran agency.

### Social
- ✅ OG and Twitter tags are present (`summary_large_image`), with `og:locale` set.
- ⚠️ The homepage OG image is an Unsplash stock photo.

---

## Schema and structured data (70)

| Type | Where | Status |
|---|---|---|
| RealEstateAgent | Every page | ✅ Valid. ⚠️ Placeholder address and phone. Missing: `logo`, `image`, `sameAs` (Instagram, Google Business Profile, Idealista…), `geo`, `openingHoursSpecification`, `priceRange`. |
| BreadcrumbList | Inner pages | ✅ |
| RealEstateListing + SingleFamilyResidence + Offer | Listing pages | ✅ Good structure: rooms, baths, floor size in MTK, price, image. ⚠️ The description is in English on non-English pages. ⚠️ `addressRegion: "El Serrat"` for a Les Salines (Ordino) property looks wrong. ❌ It's also emitted for the demo listings. |
| Article | Blog posts | ✅ ⚠️ Needs a real `author` (Person) and the correct `inLanguage`. |

**Missing opportunities:**
- `WebSite` on the homepage.
- `Organization`/`logo`.
- `FAQPage`, if FAQs are added to the guides. It no longer gets rich results for most sites, but it still helps AI answers.

---

## Performance / Core Web Vitals (50)

Measured on the live homepage, in a mobile viewport (375×812):

| Metric | Value | Target | Status |
|---|---|---|---|
| TTFB | 290 ms | < 800 ms | ✅ (prerendered, Vercel cache HIT) |
| FCP | **6.2 s** | < 1.8 s | ❌ |
| LCP (hero image) | **6.2 s** | < 2.5 s | ❌ |
| CLS | 0.00 | < 0.1 | ✅ |
| DOMContentLoaded / load | 0.56 s / 1.43 s | | ✅ The network is fast |
| Page weight | 546 KB (JS 293 KB, fonts 153 KB, images 33 KB, HTML 25 KB) | | ⚠️ Fonts are heavy |

**Diagnosis:** the network is fast, but nothing paints until JS runs.
- `components/ui/PageTransition.tsx` wraps every page in `initial={{ opacity: 0, y: 8 }}`. The hero H1 adds its own `opacity:0`, and 24 elements on the homepage start hidden.
- The browser has the hero image early (it's preloaded), but isn't allowed to show it until React hydrates and the animation runs.
- The hydration error makes this worse.
- Real-user numbers on a mid-range phone over 4G will be worse than this desktop-hosted measurement.

**Fixes:**
- Render page content visible on the server: drop the page-level fade, or animate only `transform`.
- Keep entrance animations for content below the fold.
- Font weight: 4 families are preloaded (Instrument Sans, Playfair Display, Inter, plus a fourth file). Trim unused weights, since Playfair is only used for quotes.

---

## Images (85)

- ✅ Every `<img>` has an `alt`. The 2 empty alts per page are the decorative logo, which is correct.
- ✅ Property photos are served through the Sanity CDN with `auto=format` (WebP/AVIF), responsive widths, blur placeholders and correct crops.
- ⚠️ The homepage hero alt is "Luxury home exterior at dusk", stock text that doesn't match a real property.
- ⚠️ The homepage hero and OG image are stock (Unsplash).

---

## AI search readiness / GEO (40)

- ✅ robots.txt doesn't block GPTBot, ClaudeBot, PerplexityBot or Google-Extended.
- ❌ There is no `/llms.txt` (404).
- ❌ The property catalogue (`/listings`) is invisible to non-JS crawlers, and most AI crawlers don't execute JS.
- ❌ The guides are short (~290 words) and duplicated across languages. There are few quotable, specific facts, like tax rates, residency requirements with figures, purchase costs and timelines, with sources.
- ⚠️ There are no external authority signals: no `sameAs`, no links to official sources (Govern d'Andorra, the Andorran property registry), and no verifiable reviews.
- **Citability improvements:**
  - Give each guide a short answer-first summary.
  - Add tables of costs and taxes.
  - Add dated statistics with sources.
  - Use question-style H2s ("Quant costa comprar un pis a Andorra?").

---

## Local SEO (business type: local agency)

- ❌ **NAP consistency:** the schema and footer phone and address look like placeholders and disagree with the privacy policy. Settle the real details and use them everywhere: site, schema, Google Business Profile and directories.
- ⚠️ The Google Business Profile isn't linked from the site (no `sameAs` or map embed on Contact).
- ⚠️ There are no parish landing pages for the 7 parishes (Andorra la Vella, Escaldes-Engordany, Encamp, Canillo, Ordino, La Massana, Sant Julià de Lòria), and no ski-area pages (Grandvalira / Vallnord). These match how people search ("pis en venda Escaldes").
- ⚠️ There are no reviews or ratings from a verifiable source.

---

## Pages crawled

80 URLs: 4 languages × (home, about, contact, listings, blog, 3 legal pages, 3 blog posts, 5 real listings, 4 demo listings, filtered listings), plus the 404.
