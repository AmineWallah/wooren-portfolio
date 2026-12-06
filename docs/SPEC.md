# SPEC: Artist portfolio site

Static portfolio for an illustrator (working name: **Wooren**, placeholder until confirmed). Content is edited by the artist through Pages CMS; every save rebuilds and redeploys the site.

Sections (nav order): **Illustration** (home), **Characters**, **Sketch & Practice**, **Story**, **Shop**, **Project**, **About + Contact**. No blog, no analytics. Font: Dosis everywhere.

Visual references (in project knowledge):
- `lightbox-reference.png`: the desktop lightbox to reproduce.
- `mobile-reference.png`: the mobile layout to reproduce.

---

## 1. Routes

| Route | Content |
|---|---|
| `/` | Illustration gallery (home) |
| `/characters/` | Characters (content type TBD) |
| `/sketches/` | Sketch & Practice gallery |
| `/story/` | Story index (covers of all stories) |
| `/story/<slug>/` | One story, pages in reading order |
| `/shop/` | Shop (TBD: external link or page) |
| `/project/` | Project (TBD) |
| `/contact/` | About + contact |
| `/404` | Not found page, same layout |

Breakpoint: **mobile ≤ 768px, desktop ≥ 769px**. One breakpoint, used everywhere.

---

## 2. Desktop layout (≥ 769px)

### Background (wallpaper)
- A full-viewport background image chosen by the artist in the CMS.
- Covers the whole page (`cover`, centered) and stays fixed while content scrolls. Implement it as a fixed-position layer behind the content, not `background-attachment: fixed`, which is unreliable.
- A fallback background color from settings is used while the image loads or if none is set.
- The site serves an optimized version of the image, not the original upload.

### Header (one row at the top, like the csasaki.com desktop header)
- **Left:** the artist name, large, thin Dosis. Links home.
- **Next to it:** the nav links, smaller, grey; the current section is dark. Labels come from the CMS. The nav wraps onto a second line on narrow desktop widths.
- **Right:** social icons from the CMS list (currently X and Bluesky), in CMS order. Each opens in a new tab and has an accessible label.
- **Legibility:** the header sits on a backdrop whose style is set in settings: `glass` (default), `solid`, or `none`.

### Gallery pages (Illustration, Sketches)
- A grid of thumbnails over the wallpaper.
- Masonry-style columns that keep each image's own aspect ratio (no cropping), consistent gaps, 3 to 4 columns depending on viewport width.
- Hover: subtle feedback (slight lift or brightness change).
- Clicking a thumbnail opens the lightbox at that image.

---

## 3. Lightbox (desktop only)

Reproduce `lightbox-reference.png`.

- **Overlay:** full screen, solid background (white by default, color configurable in settings). The wallpaper is not visible behind it.
- **Top-left:** artist name. **Top-right:** close button (×).
- **Center:** the selected image, as large as fits above the filmstrip, never upscaled beyond its natural size, aspect ratio preserved.
- **Bottom: filmstrip ("photo roll").** Small thumbnails of every image in the current section or story, at a fixed height (~40px), wrapping onto several centered rows if needed. The current image is at full opacity and clearly marked; the others are dimmed (~50% opacity) and go to full opacity on hover. Clicking a thumbnail switches to that image.
- **Fade-in:** the image fades in (opacity 0 → 1, about 250–300ms, ease-out) when the lightbox opens and on every switch. The fade starts only once the new image has loaded, so it never appears half-loaded. No animation when `prefers-reduced-motion` is set.
- **Controls:** ← / → keys move to the previous/next image (wrapping around). Esc, the × button, and a click on the empty overlay area close the lightbox. Optional prev/next arrows appear on hover near the image edges.
- **Preloading:** the previous and next full-size images are preloaded.
- **Deep links:** while it's open, the URL hash is `#<image-slug>`. Loading a URL with that hash opens the lightbox at that image. Browser Back closes the lightbox.
- **Focus and scroll:** focus is trapped inside while open and returns to the clicked thumbnail on close. Page scroll is locked.
- **Captions:** none in v1 (matches the reference). See open questions.

---

## 4. Mobile layout (≤ 768px)

Reproduce `mobile-reference.png`.

- **Background:** plain white. No wallpaper, and the wallpaper file must not be downloaded at all on mobile.
- **Menu:** a "Menu" button, centered at the top. Tapping it expands a full-width dark panel (near-black) above the button, with the section links centered and stacked vertically in light grey text with generous spacing. Tapping "Menu" again or tapping a link collapses it. The open/close animation respects reduced motion. The button has `aria-expanded` and `aria-controls`.
- **Social icons:** a row inside the menu panel, below the links.
- **Name:** below the Menu button, the artist name, large and centered, in a thin/light display font.
- **Galleries:** images stacked in a single column at full content width, natural aspect ratio, with comfortable vertical spacing.
- **Tapping an image:** does nothing in v1 (no lightbox on mobile). See open questions.
- **Story:** pages stacked vertically in reading order, so the page itself works as a scroll reader.
- **Contact:** plain text on white.

---

## 5. Story section

- A story has a title, a slug, an optional cover (falls back to the first page), an optional short description, and an ordered list of page images.
- **Desktop:** `/story/` shows a grid of story covers with titles. `/story/<slug>/` shows the pages as a grid in reading order with page numbers. Clicking a page opens the lightbox with the story's pages as the filmstrip, so the lightbox doubles as the page reader.
- **Mobile:** pages stacked vertically.

---

## 6. Contact page

- Content: a markdown body (bio, commission info), an optional portrait image, and an email shown as a `mailto:` link. Social links are already in the header.
- Desktop: the text sits in a readable panel over the wallpaper, using the same backdrop style as the header.
- No contact form in v1.

---

## 7. Editable in the CMS

| Area | Fields |
|---|---|
| Site settings | artist name, wallpaper image, fallback background color, header backdrop style (`glass` / `solid` / `none`), lightbox background color, nav labels (fixed order), social links (platform + URL, reorderable), SEO description, default share image, footer credit on/off |
| Illustration (live), Characters, Sketch & Practice | a reorderable list per section; per piece: image (required), title (required), alt text (optional), hidden toggle |
| Stories | title, cover, description, date, pages (reorderable list of images, each with optional alt) |
| Contact | body text, portrait, email |

All CMS labels use plain English that a non-developer understands.

**Ordering:** pieces appear in the order of the CMS list (drag and drop). Hidden entries are left out of the build entirely.

---

## 8. Non-functional requirements

- **Images:** the artist uploads originals at any size; the site serves AVIF/WebP at appropriate sizes for thumbnails, lightbox and wallpaper. Images below the fold are lazy-loaded. Every image has explicit width/height (no layout shift).
- **Performance:** Lighthouse performance ≥ 90 on mobile for gallery pages.
- **Without JS:** galleries still render, and thumbnails link to the full-size image. The lightbox and the mobile menu are progressive enhancements. Without JS, the mobile menu falls back to an always-visible link list.
- **No external requests:** no Google Fonts, no CDNs, no third-party scripts. The site must work for visitors in mainland China (on a VPN or not) without hanging on blocked resources.
- **SEO:** a title and description per page, Open Graph image, canonical URLs, sitemap.
- **Footer:** removed for now (`Footer.astro` is kept but not rendered).

---

## 9. Open questions (build with these defaults until answered)

| # | Question | Default for now |
|---|---|---|
| 1 | Domain name (registered on Aliyun)? | Deploy to the GitHub Pages URL; keep `site`/`base` in one config place so switching to the custom domain is a single change |
| 2 | What do Characters, Shop and Project contain? Is Shop an external link? | Placeholder routes |
| 3 | Exact section labels ("Sketches" or "Sketchbook", etc.) | Illustration, Sketches, Story, Contact |
| 4 | Which social platforms? | X, Bluesky, Instagram, FurAffinity, Tumblr, Ko-fi, Patreon, YouTube, Weibo, Bilibili, email, generic link |
| 5 | One story or several? | Support several; the index still works with one |
| 6 | Should tapping an image on mobile open anything? | No |
| 7 | Captions in the lightbox? | No |
| 8 | Should Sketches look different from Illustration (for example a denser grid)? | Same layout |
