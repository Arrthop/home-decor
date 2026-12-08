# QA report

Date: 8 December 2026. Build: Astro 5, 29 static pages.

## Checks run

| Check | Result |
| --- | --- |
| Production build | Passes |
| Brand-name scan (`scripts/check-names.mjs`, runs on every build over `dist/`, file names and text) | Passes: no third-party names. Source, scripts and docs also scanned: clean |
| Browser console, home and Brick Cladding at 1440 x 900 and 375 x 812 | No errors |
| Home hero, shelf, by-room list, room assembly, process | Checked at 1440 x 900 and 375 x 812 |
| Shelf → room assembly scroll | Fixed: pinned sections are now created in page order, so the room no longer starts early, jumps back, or leaves a gap |
| WebGL brick wall | Renders on the Brick Cladding page; falls back to a still wall image without WebGL |
| Reduced motion | Pinning, scrubbing and smooth scroll off; content shown immediately |
| Structured data | `HomeAndConstructionBusiness` on every page, `BreadcrumbList`, `Product` and `FAQPage` on Brick Cladding, `ProductGroup` on each series |
| Sitemap and robots | `sitemap-index.xml` generated (404 excluded); `robots.txt` points to it |
| Social cards | One 1200 x 630 card per page in `public/assets/og/` |

**Not run:** Lighthouse. Run it against https://homedecorco.in after deploy (Chrome DevTools → Lighthouse, mobile).

## Decisions and known limits

- **Sixteen collections, not eighteen.** The brief says eighteen but lists sixteen. The site shows the sixteen listed.
- **Shade names are descriptive** (for example "Fired red", "Ochre speckle"), written for the site. The product codes (CBK 01, 03–12, 18–22) match the product sheets.
- **"25 premium products" is not used** on the new site: the brief forbids figures that can't be verified. "Six countries" appears once, as the business stated it.
- **Collection imagery:** fifteen collections use generated textures until real photography is supplied (see `ASSET-MANIFEST.md`).
- **Enquiry form:** GitHub Pages cannot run a server function, so the form opens WhatsApp with the enquiry written out. Email delivery needs a host that runs `functions/api/enquiry.ts`.

## Open placeholders (shown as "To be confirmed")

| Where | What is needed |
| --- | --- |
| `site.json` | Business email, showroom address, opening hours, map embed URL, analytics IDs |
| `brick.json` | Price per m², weight per m², coverage per box, minimum order, warranty, fire rating, installation method and adhesive |
| `categories.json` (each of 15 collections) | Formats and sizes, finishes, installation method, care and maintenance |
| `projects.json` | Three project names, cities, years, briefs and photographs. No projects are shown as real until these are supplied |
