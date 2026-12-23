/**
 * Desktop lightbox. A page can hold several viewers ("groups"), e.g. one per story;
 * a trigger opens the viewer whose group matches its data-lightbox-group.
 * Mobile: taps do nothing (spec §4), except triggers marked data-lightbox-mobile="follow",
 * which navigate to their link (a story's own page).
 * State lives in the URL hash (#<slug>) so images can be linked and Back closes the viewer.
 */
import { DESKTOP_MIN_WIDTH } from '../config/site';
import type { LightboxItem } from '../lib/lightbox-data';

const desktop = window.matchMedia(`(min-width: ${DESKTOP_MIN_WIDTH}px)`);
const currentHashSlug = () => decodeURIComponent(location.hash.slice(1));

function initLightbox(dialog: HTMLDialogElement) {
  const group = dialog.dataset.lightbox ?? 'main';
  const dataEl = document.querySelector(`script[data-lightbox-data="${CSS.escape(group)}"]`);
  const items = JSON.parse(dataEl?.textContent ?? '[]') as LightboxItem[];
  if (items.length === 0) return;

  const image = dialog.querySelector<HTMLImageElement>('[data-lightbox-image]')!;
  const stage = dialog.querySelector<HTMLElement>('[data-lightbox-stage]')!;
  const status = dialog.querySelector<HTMLElement>('[data-lightbox-status]')!;
  const thumbs = [...dialog.querySelectorAll<HTMLButtonElement>('[data-film-index]')];

  let current = -1;
  let trigger: HTMLElement | null = null;
  /** True when opening created a history entry, so closing should go Back. */
  let pushedEntry = false;
  /** Increments on every switch; stale image loads check it and bail out. */
  let loadToken = 0;

  const wrap = (i: number) => (i + items.length) % items.length;
  const indexOfSlug = (slug: string) => items.findIndex((item) => item.slug === slug);
  const hashFor = (i: number) => `#${encodeURIComponent(items[i].slug)}`;

  function preload(i: number) {
    const item = items[wrap(i)];
    const img = new Image();
    img.sizes = item.full.sizes;
    img.srcset = item.full.srcset;
    img.src = item.full.src;
  }

  async function show(i: number) {
    current = wrap(i);
    const item = items[current];
    const token = ++loadToken;

    image.classList.remove('is-visible');
    image.alt = item.alt;
    image.width = item.full.width;
    image.height = item.full.height;
    // Never upscale beyond the largest generated size
    image.style.maxWidth = `min(100%, ${item.full.width}px)`;
    image.sizes = item.full.sizes;
    image.srcset = item.full.srcset;
    image.src = item.full.src;

    thumbs.forEach((thumb, t) => thumb.setAttribute('aria-current', String(t === current)));
    status.textContent = `${item.title}, image ${current + 1} of ${items.length}`;

    try {
      await image.decode();
    } catch {
      // Superseded by a newer switch, or failed to decode; handled below
    }
    if (token !== loadToken) return;
    // Next frame so the browser registers opacity 0 before fading in
    requestAnimationFrame(() => image.classList.add('is-visible'));

    if (items.length > 1) {
      preload(current + 1);
      preload(current - 1);
    }
  }

  function openView(i: number) {
    document.documentElement.classList.add('lightbox-open');
    if (!dialog.open) {
      dialog.showModal();
      // Focus the viewer itself, not its first link, so no focus ring appears on the artist name
      dialog.focus();
    }
    void show(i);
  }

  function open(i: number, opts: { from: HTMLElement | null; pushHistory: boolean }) {
    trigger = opts.from;
    openView(i);
    if (opts.pushHistory) {
      history.pushState({ lightbox: group }, '', hashFor(current));
      pushedEntry = true;
    } else {
      history.replaceState(history.state, '', hashFor(current));
      pushedEntry = false;
    }
  }

  function go(delta: number) {
    void show(current + delta);
    history.replaceState(history.state, '', hashFor(current));
  }

  /** Close the dialog UI only (no history changes). */
  function closeView() {
    if (!dialog.open) return;
    dialog.close();
    document.documentElement.classList.remove('lightbox-open');
    loadToken++;
    image.classList.remove('is-visible');
    const returnTo =
      trigger ??
      document.getElementById(items[current]?.slug ?? '') ??
      document.querySelector<HTMLElement>(`[data-lightbox-group="${CSS.escape(group)}"]`);
    returnTo?.focus({ preventScroll: true });
    trigger = null;
    current = -1;
  }

  /** User asked to close: undo the history entry we created, or just clear the hash. */
  function requestClose() {
    if (pushedEntry) {
      pushedEntry = false;
      history.back(); // popstate -> closeView()
    } else {
      history.replaceState(history.state, '', location.pathname + location.search);
      closeView();
    }
  }

  // Triggers for this group (delegated so any component can opt in)
  document.addEventListener('click', (event) => {
    const link = (event.target as Element).closest<HTMLElement>('[data-lightbox-index]');
    if (!link || (link.dataset.lightboxGroup ?? 'main') !== group) return;
    const mouse = event as MouseEvent;
    if (mouse.button !== 0 || mouse.metaKey || mouse.ctrlKey || mouse.shiftKey || mouse.altKey) return;
    if (!desktop.matches) {
      if (link.dataset.lightboxMobile !== 'follow') event.preventDefault(); // mobile: nothing, or follow the link
      return;
    }
    event.preventDefault();
    open(Number(link.dataset.lightboxIndex), { from: link, pushHistory: true });
  });

  dialog.querySelector('[data-lightbox-close]')!.addEventListener('click', requestClose);
  dialog.querySelector('[data-lightbox-prev]')!.addEventListener('click', () => go(-1));
  dialog.querySelector('[data-lightbox-next]')!.addEventListener('click', () => go(1));

  thumbs.forEach((thumb) =>
    thumb.addEventListener('click', () => {
      const i = Number(thumb.dataset.filmIndex);
      if (i !== current) go(i - current);
    }),
  );

  dialog.addEventListener('click', (event) => {
    // Empty space around the image closes
    if (event.target === dialog || event.target === stage) {
      requestClose();
      return;
    }
    // Links to the page you're already on (artist name, current section): close instead of reloading
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[href]');
    if (link && link.origin === location.origin && link.pathname === location.pathname) {
      event.preventDefault();
      requestClose();
    }
  });

  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      go(1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      go(-1);
    }
  });

  // Esc: route through requestClose so history stays consistent
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    requestClose();
  });

  window.addEventListener('popstate', () => {
    const i = indexOfSlug(currentHashSlug());
    if (i === -1) {
      pushedEntry = false;
      closeView();
    } else if (desktop.matches) {
      openView(i); // forward navigation back onto one of this viewer's images
    }
  });

  desktop.addEventListener('change', (event) => {
    if (!event.matches && dialog.open) requestClose();
  });

  // Deep link: page loaded with #<slug> belonging to this viewer
  const initial = indexOfSlug(currentHashSlug());
  if (initial !== -1 && desktop.matches) open(initial, { from: null, pushHistory: false });
}

document.querySelectorAll<HTMLDialogElement>('dialog[data-lightbox]').forEach(initLightbox);
