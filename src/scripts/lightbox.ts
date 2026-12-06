/**
 * Desktop lightbox. Mobile: taps on gallery items do nothing (spec §4).
 * State lives in the URL hash (#<slug>) so images can be linked and Back closes the viewer.
 */
import { DESKTOP_MIN_WIDTH } from '../config/site';
import type { LightboxItem } from '../lib/lightbox-data';

const dialog = document.querySelector<HTMLDialogElement>('[data-lightbox]');
const dataEl = document.getElementById('lightbox-data');

if (dialog && dataEl) {
  const items = JSON.parse(dataEl.textContent ?? '[]') as LightboxItem[];
  const image = dialog.querySelector<HTMLImageElement>('[data-lightbox-image]')!;
  const stage = dialog.querySelector<HTMLElement>('[data-lightbox-stage]')!;
  const status = dialog.querySelector<HTMLElement>('[data-lightbox-status]')!;
  const thumbs = [...dialog.querySelectorAll<HTMLButtonElement>('[data-film-index]')];
  const desktop = window.matchMedia(`(min-width: ${DESKTOP_MIN_WIDTH}px)`);

  let current = -1;
  let trigger: HTMLElement | null = null;
  /** True when opening created a history entry, so closing should go Back. */
  let pushedEntry = false;
  /** Increments on every switch; stale image loads check it and bail out. */
  let loadToken = 0;

  const wrap = (i: number) => (i + items.length) % items.length;
  const indexOfSlug = (slug: string) => items.findIndex((item) => item.slug === slug);
  const currentHashSlug = () => decodeURIComponent(location.hash.slice(1));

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

  function open(i: number, opts: { from: HTMLElement | null; pushHistory: boolean }) {
    trigger = opts.from;
    document.documentElement.classList.add('lightbox-open');
    if (!dialog!.open) dialog!.showModal();
    void show(i);
    const hash = `#${encodeURIComponent(items[current].slug)}`;
    if (opts.pushHistory) {
      history.pushState({ lightbox: true }, '', hash);
      pushedEntry = true;
    } else {
      history.replaceState(history.state, '', hash);
      pushedEntry = false;
    }
  }

  function go(delta: number) {
    void show(current + delta);
    history.replaceState(history.state, '', `#${encodeURIComponent(items[current].slug)}`);
  }

  /** Close the dialog UI only (no history changes). */
  function closeView() {
    if (!dialog!.open) return;
    dialog!.close();
    document.documentElement.classList.remove('lightbox-open');
    loadToken++;
    image.classList.remove('is-visible');
    const returnTo = trigger ?? document.getElementById(items[current]?.slug ?? '');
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

  // Gallery clicks (delegated so any component can opt in with data-lightbox-index)
  document.addEventListener('click', (event) => {
    const link = (event.target as Element).closest<HTMLElement>('[data-lightbox-index]');
    if (!link) return;
    const mouse = event as MouseEvent;
    if (mouse.button !== 0 || mouse.metaKey || mouse.ctrlKey || mouse.shiftKey || mouse.altKey) return;
    event.preventDefault();
    if (!desktop.matches) return; // mobile: tapping does nothing for now
    open(Number(link.dataset.lightboxIndex), { from: link, pushHistory: true });
  });

  dialog.querySelector('[data-lightbox-close]')!.addEventListener('click', requestClose);

  // Links to the page you're already on (artist name, current section): close instead of reloading
  dialog.addEventListener('click', (event) => {
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[href]');
    if (link && link.origin === location.origin && link.pathname === location.pathname) {
      event.preventDefault();
      requestClose();
    }
  });
  dialog.querySelector('[data-lightbox-prev]')!.addEventListener('click', () => go(-1));
  dialog.querySelector('[data-lightbox-next]')!.addEventListener('click', () => go(1));

  thumbs.forEach((thumb) =>
    thumb.addEventListener('click', () => {
      const i = Number(thumb.dataset.filmIndex);
      if (i !== current) go(i - current);
    }),
  );

  // Clicking empty space around the image closes
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog || event.target === stage) requestClose();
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
      // Forward navigation back onto an image URL
      document.documentElement.classList.add('lightbox-open');
      if (!dialog.open) dialog.showModal();
      void show(i);
    }
  });

  desktop.addEventListener('change', (event) => {
    if (!event.matches && dialog.open) requestClose();
  });

  // Deep link: page loaded with #<slug>
  const initial = indexOfSlug(currentHashSlug());
  if (initial !== -1 && desktop.matches) {
    open(initial, { from: null, pushHistory: false });
  }
}
