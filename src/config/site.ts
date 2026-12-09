/**
 * Deployment target. Before the custom domain exists the site lives at
 * https://aminewallah.github.io/wooren-portfolio/, so every URL needs the base path.
 * After the domain is set up: SITE_URL = 'https://<domain>', BASE_PATH = '/', and add public/CNAME.
 */
export const SITE_URL = 'https://aminewallah.github.io';
export const BASE_PATH = '/wooren-portfolio/';

/** Single layout breakpoint. CSS uses the literal `@media (min-width: 769px)`. */
export const DESKTOP_MIN_WIDTH = 769;

/** Prefix an internal path with the base path. withBase('/sketches/') -> '/wooren-portfolio/sketches/' */
export function withBase(path: string): string {
  const base = BASE_PATH.endsWith('/') ? BASE_PATH.slice(0, -1) : BASE_PATH;
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${base}${clean}`;
}

/**
 * Contact-form relay (Cloudflare Worker in /relay). Empty string = form not connected.
 * Set to the Worker URL after `npm run deploy` in /relay, e.g. 'https://wooren-contact-relay.<account>.workers.dev'.
 */
export const CONTACT_ENDPOINT = 'https://wooren-contact-relay.aminewallah.workers.dev';
