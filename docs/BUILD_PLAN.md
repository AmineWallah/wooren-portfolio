# BUILD PLAN

Work one milestone per request. Each one ends with its "done when" checks passing.

## M0: Scaffold and deploy pipeline
Astro project, allowed dependencies, `tsconfig`, `config/site.ts`, `tokens.css` / `base.css`, empty folder skeleton, `deploy.yml`, a placeholder `index.astro`.
**Done when:** a push to `main` deploys a placeholder page to the GitHub Pages URL, with assets loading under the `base` path.

## M1: Content layer
`content.config.ts` with every schema, sample content using placeholder images (3 illustration pieces, 3 sketches, 1 story with 4 pages, contact, settings with 3 socials and a wallpaper), plus `lib/settings.ts` and `lib/content.ts`.
**Done when:** `astro build` passes, sorting and hidden filtering work, and `image()` works in the settings entry (or the documented fallback is applied).

## M2: Layout shell
`BaseLayout`, `Background`, `Header` (SocialLinks | NavBar | SiteTitle), `MobileMenu` + `mobile-menu.ts`, `Panel`, `Footer`, settings colors as CSS variables.
**Done when:** desktop shows the wallpaper with a centered nav and socials on the left. Mobile matches `mobile-reference.png` (white background, Menu toggle, dark panel, big centered name). The network tab on a mobile viewport shows no wallpaper request. The menu works by keyboard, and the link list is visible with JS off.

## M3: Galleries
`lib/images.ts`, `GalleryGrid`, `GalleryItem`, routes `/` and `/sketches/`.
**Done when:** desktop shows a masonry grid over the wallpaper and mobile a single column. No layout shift, lazy loading below the fold, AVIF/WebP served.

## M4: Lightbox
`lib/lightbox-data.ts`, `Lightbox.astro`, `Filmstrip.astro`, `scripts/lightbox.ts`.
**Done when:** it matches `lightbox-reference.png`, the fade starts only after load, ←/→/Esc/× and overlay click work, `#slug` deep links and Back behave, focus returns to the thumbnail, reduced motion disables the fade, and it's inactive on mobile.

## M5: Story
`StoryCard`, `/story/`, `/story/[slug]/`.
**Done when:** the cover grid works, a story page shows numbered pages, the lightbox follows reading order, and mobile stacks the pages vertically.

## M6: Contact
`/contact/` with `Panel`, portrait, `mailto:`.
**Done when:** it's readable over any wallpaper (test a very light one and a very busy one) and plain on mobile.

## M7: CMS
`.pages.yml`.
**Done when:** through Pages CMS I can add a piece with an image, reorder social links, change the wallpaper, add a story page and reorder it, and hide a piece. Each save triggers a deploy that shows the change.

## M8: Polish
SEO / Open Graph / sitemap, `404.astro`, favicon, Lighthouse pass, no-JS pass, external-request audit.
**Done when:** Lighthouse mobile performance ≥ 90 on `/`, and zero requests to third-party domains.

## M9: Handoff
Custom domain (`public/CNAME`, `base` = `/`, HTTPS enforced), and a one-page guide for the artist (`ARTIST_GUIDE.md`: how to log in, upload, reorder, change the wallpaper, and "turn on your VPN if it fails").
**Done when:** the site is live on the domain over HTTPS, and the artist has published one change himself.
