import { DESKTOP_MIN_WIDTH } from '../config/site';

const root = document.querySelector<HTMLElement>('[data-mobile-menu]');
const toggle = root?.querySelector<HTMLButtonElement>('[data-mobile-menu-toggle]');
const panel = root?.querySelector<HTMLElement>('[data-mobile-menu-panel]');

if (root && toggle && panel) {
  const isOpen = () => root.hasAttribute('data-open');

  const setOpen = (open: boolean) => {
    root.toggleAttribute('data-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    // Closed panel must not be reachable by keyboard or screen readers
    panel.inert = !open;
  };

  setOpen(false);

  toggle.addEventListener('click', () => setOpen(!isOpen()));

  panel.addEventListener('click', (event) => {
    if ((event.target as Element).closest('a')) setOpen(false);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen()) {
      setOpen(false);
      toggle.focus();
    }
  });

  // Reset when resizing into the desktop layout
  window.matchMedia(`(min-width: ${DESKTOP_MIN_WIDTH}px)`).addEventListener('change', (event) => {
    if (event.matches) setOpen(false);
  });
}
