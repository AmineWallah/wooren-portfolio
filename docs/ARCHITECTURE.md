# ARCHITECTURE

## 1. Stack

| Concern | Choice |
|---|---|
| Framework | Astro 7 (static output), Node ≥ 22.23.4 |
| Language | TypeScript, `strict` |
| Content | Astro Content Layer: `src/content.config.ts` with `glob()` / `file()` loaders, zod schemas, `image()` helper for every image field |
| Images | `astro:assets` (`<Picture>`, `getImage()`), sharp |
| Styling | Plain CSS. Global tokens in `src/styles/tokens.css`, everything else scoped in `.astro` files |
| Client JS | Vanilla TypeScript modules loaded through Astro `<script>` tags. No frameworks, no libraries |
| Icons | `astro-icon` with `@iconify-json/simple-icons` (brands) and `@iconify-json/lucide` (UI: menu, close, arrows, mail, link fallback). Icons are inlined at build time |
| Fonts | Dosis only, self-hosted through `@fontsource/dosis` (300, 400, 500) |
| CMS | Pages CMS, config in `.pages.yml` at the repo root |
| Hosting | GitHub Pages, deployed by GitHub Actions (`withastro/action` + `actions/deploy-pages`) |

**Allowed dependencies:** `astro`, `sharp`, `astro-icon`, `@iconify-json/simple-icons`, `@iconify-json/lucide`, `@fontsource/dosis`, `@astrojs/sitemap`. Dev only: `prettier`, `prettier-plugin-astro`. Anything else needs approval.

**Hard rule:** no runtime requests to third-party domains (fonts, icons, analytics, CDNs). The artist is in mainland China.

**AI-training opt-out:** `public/robots.txt` disallows the known AI training crawlers (search engines stay allowed), and `BaseLayout` adds `<meta name="robots" content="noai, noimageai">`. robots.txt only takes effect at a domain root, so it starts working once the custom domain is live.

---

## 2. Folder structure

```
/
├── .github/
│   └── workflows/
│       └── deploy.yml              # build + deploy to GitHub Pages
├── .pages.yml                      # Pages CMS config
├── astro.config.mjs                # site/base, integrations, image settings
├── package.json
├── tsconfig.json
├── public/
│   ├── CNAME                       # added once the domain is known
│   ├── favicon.svg
│   └── robots.txt
└── src/
    ├── content.config.ts           # all collection schemas
    ├── content/                    # everything the CMS edits
    │   ├── settings/
    │   │   └── site.json           # single settings object
    │   ├── galleries/              # one .json per gallery section: { items: [...] }
    │   ├── stories/                # (planned)
    │   └── pages/
    │       └── contact.md
    ├── assets/
    │   └── uploads/                # CMS media folder (originals)
    ├── icons/                      # custom SVG icons for astro-icon (platforms missing from simple-icons)
    ├── config/
    │   ├── site.ts                 # site URL, base path, breakpoint value
    │   ├── sections.ts             # section registry (key, route, collection, default label)
    │   └── socials.ts              # platform -> icon name + label mapping
    ├── lib/
    │   ├── settings.ts             # getSettings(): typed settings entry
    │   ├── content.ts              # getPieces(gallery): visible items in CMS order + slugs
    │   ├── masonry.ts              # build-time column distribution
    │   ├── images.ts               # image presets + builders (thumb, full, film, wallpaper, og)
    │   └── lightbox-data.ts        # toLightboxItems(): entries -> serializable LightboxItem[]
    ├── layouts/
    │   └── BaseLayout.astro        # <head>, SEO, fonts, Background, Header, MobileMenu, Footer, slot
    ├── components/
    │   ├── layout/
    │   │   ├── Background.astro    # fixed wallpaper layer, desktop only
    │   │   ├── Header.astro        # desktop header: SiteTitle + NavBar | SocialLinks
    │   │   ├── NavBar.astro        # section links from registry + settings labels
    │   │   ├── MobileMenu.astro    # Menu button + dark panel (links + socials)
    │   │   ├── SiteTitle.astro     # artist name (variants: header, mobile hero, lightbox)
    │   │   ├── Panel.astro         # readable backdrop wrapper (glass/solid/none)
    │   │   └── Footer.astro
    │   ├── social/
    │   │   └── SocialLinks.astro   # icon row from settings.socials
    │   ├── gallery/
    │   │   ├── GalleryGrid.astro   # responsive grid (masonry desktop, single column mobile)
    │   │   └── GalleryItem.astro   # <a> + <Picture>, data-lightbox-index
    │   ├── story/
    │   │   └── StoryCard.astro     # cover + title for /story/
    │   └── lightbox/
    │       ├── Lightbox.astro      # <dialog> markup + JSON data island + script import
    │       └── Filmstrip.astro     # thumbnail strip markup (server-rendered)
    ├── scripts/
    │   ├── lightbox.ts             # all lightbox behavior
    │   └── mobile-menu.ts          # menu toggle behavior
    ├── pages/
    │   ├── index.astro             # Illustration (thin: data + GalleryGrid + Lightbox)
    │   ├── sketches.astro          # Sketches (same composition)
    │   ├── story/
    │   │   ├── index.astro
    │   │   └── [slug].astro
    │   ├── contact.astro
    │   └── 404.astro
    └── styles/
        ├── tokens.css              # colors, spacing, type scale, z-index, durations
        ├── base.css                # reset, typography, focus styles, reduced motion
        └── utilities.css           # visually-hidden etc. (keep tiny)
```

**Principles**
- Route files are thin: fetch data with `lib/*`, pass props to components. No business logic in pages.
- Components get typed `Props` and never read collections themselves, except `BaseLayout`, which reads settings once.
- Sections are registered in `config/sections.ts`. Adding a gallery section means one registry entry, one collection and one route file.

---

## 3. Data model (`src/content.config.ts`)

All CMS-edited data is JSON. Every content file sits at `src/content/<folder>/`, so image paths are stored as `../../assets/uploads/<file>` (Pages CMS media `output`).

### `settings`: `glob()` on `src/content/settings/*.json`, one file `site.json` (entry id `site`)
A plain JSON object:
```
artistName, wallpaper?: image(), backgroundColor, headerStyle: 'glass'|'solid'|'none',
lightboxBackground, navLabels: { illustration, characters, sketches, story, shop, project, contact },
socials: [{ platform, url }], seoDescription, shareImage?: image(), showCredit
```
The CMS currently exposes only `wallpaper`. `.pages.yml` sets `settings.content.merge: true` so saving never drops the other keys.

### `galleries`: `glob()` on `src/content/galleries/*.json`, one file per gallery section (entry id = section key)
```
{ "items": [ { image: image(), title, alt?, hidden? }, ... ] }
```
- **Array order = display order.** The CMS edits `items` as a drag-and-drop list: add, remove, reorder and rename all happen in one file.
- `lib/content.ts` `getPieces(key)` filters hidden items, falls back to the title for alt text, and derives a stable, deduplicated `slug` from the title (used for lightbox deep links later).
- Live now: `illustration.json` (home page). Characters and Sketch & Practice will be `characters.json` / `sketches.json` with the same shape.

### Planned: `stories`, `pages` (contact). Same approach, to be defined in their milestones.

## 4. Image pipeline (`src/lib/images.ts`)

| Preset | Use | Output |
|---|---|---|
| `thumb` | gallery grid | `<Picture>` AVIF + WebP, widths 400 / 800 / 1200, `sizes="(min-width: 769px) 30vw, 100vw"` |
| `film` | lightbox filmstrip | WebP, height 80 (2× the 40px display) |
| `full` | lightbox main image | WebP, widths 1280 / 1920 / 2560 with srcset + sizes |
| `wallpaper` | desktop background | `getImage()` AVIF + WebP at 1920 and 2560, quality ~70 |
| `og` | share image | JPEG 1200×630 |

- **One gallery markup for both layouts.** `lib/masonry.ts` assigns items to 3 columns at build time (shortest column first, using aspect ratios), so CMS order reads left to right on desktop. On mobile the column wrappers become `display: contents` and each item's `order: <index>` restores the CMS order in a single column. `sizes` covers both layouts.
- **Wallpaper:** `Background.astro` outputs a `<style>` whose `background-image: image-set(...)` sits *inside* `@media (min-width: 769px)`. Mobile never matches the rule, so it never downloads the file. The layer is `position: fixed; inset: 0; z-index: var(--z-background); background-size: cover; background-position: center`.
- Astro caches transformed images in `node_modules/.astro`; `withastro/action` caches that directory between CI runs.

---

## 5. Lightbox data flow

1. **Server:** the route builds `LightboxItem[]` with `lib/lightbox-data.ts`:
   ```ts
   type LightboxItem = {
     slug: string; alt: string; title: string;
     full: { src: string; srcset: string; sizes: string; width: number; height: number };
     film: { src: string; width: number; height: number };
   };
   ```
2. `GalleryItem` renders `<a href={full.src} data-lightbox-index={i}>`, so without JS the link opens the image.
3. `Lightbox.astro` renders an empty `<dialog>` shell, `Filmstrip` markup, and `<script type="application/json" id="lightbox-data">` holding the items.
4. **`scripts/lightbox.ts`:**
   - Activates only when `matchMedia('(min-width: 769px)')` matches, and re-checks on change. On mobile, clicks on gallery links are prevented (no navigation to the raw file).
   - Handles open/close (`showModal()`), the current index, ←/→ with wraparound, Esc, overlay clicks.
   - Fade: swap `src`/`srcset`, wait for `decode()`, then add the visible class (CSS opacity transition).
   - Preloads index ±1.
   - Hash sync: `history.pushState` on open, `replaceState` on switch, `popstate` closes; opens from the hash on load.
   - Moves focus to the dialog on open and back to the trigger on close; native `<dialog>` handles the focus trap; scroll lock on `<html>`.
5. **Stories** reuse the exact same components with the story's pages as items.

---

## 6. Responsive and styling rules

- **Breakpoint:** 768/769px. In CSS, write it literally as `@media (min-width: 769px)`, since custom properties can't be used in media queries. In JS, import it from `config/site.ts`. Nowhere else.
- **Mobile-first:** base styles are mobile (white background, Menu button, single column); desktop adds the wallpaper, Header and masonry grid. Hide `Header` on mobile and `MobileMenu` on desktop with CSS.
- **Tokens:** all colors, spacing, font sizes, radii, z-indexes and durations live in `tokens.css`. Settings colors are injected as CSS custom properties on `<html>` by `BaseLayout`.
- **Class names:** short, component-scoped (Astro scoping), no utility-class soup.
- **Motion:** every transition reads a duration token, and `prefers-reduced-motion: reduce` sets those tokens to 0.

---

## 7. CMS (`.pages.yml`)

- **media:** `input: src/assets/uploads`, `output: ../../assets/uploads`.
- **settings.content.merge: true:** saves keep JSON keys that aren't shown in the forms.
- **content entries (current):**
  - `illustration`: type `file`, `src/content/galleries/illustration.json`, `operations: false`, field `items` = list of objects (image, title, alt, hidden).
  - `settings`: type `file`, `src/content/settings/site.json`, `operations: false`, field `wallpaper` only.
- **Access:** the Pages CMS GitHub App is installed on this repo only. Editing requires write access to the repo. Nobody else is invited yet.
- Labels and descriptions are written for the artist.

## 8. Deploy

- **`.github/workflows/deploy.yml`:** runs on push to `main` and on manual dispatch. Steps: `actions/checkout@v7` → `withastro/action@v6` (caches `node_modules/.astro` itself, so there's no separate cache step) → `actions/deploy-pages@v5`.
- **Repo settings:** Settings → Pages → Source: GitHub Actions. The repo is public (free plan).
- **`site`/`base`:** set in `config/site.ts`, read by `astro.config.mjs`. Before the domain exists, use `base` = `/<repo>/` and build every internal link and asset URL through it. After the domain: `base` = `/` and add `public/CNAME`.
- **Limits:** GitHub Pages publishes at most about 1 GB. The output contains only optimized images, so that's fine. Keep an eye on repo size, since originals live in git. Warn the artist if uploads are over 20 MB each.

---

## 9. Code conventions

- TypeScript strict, no `any`, typed `Props` in every component.
- No content strings in components. Accessibility labels may be composed from settings data.
- Every image has alt text (`alt ?? title`). Decorative images use `alt=""`.
- Focus styles are visible on every interactive element.
- Keep files small. A component over ~150 lines is a hint to split it.
- Comments explain *why*, not *what*.
