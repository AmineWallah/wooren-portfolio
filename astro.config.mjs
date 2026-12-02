import { defineConfig } from 'astro/config';
import icon from 'astro-icon';
import { SITE_URL, BASE_PATH } from './src/config/site';

export default defineConfig({
  site: SITE_URL,
  base: BASE_PATH,
  trailingSlash: 'always',
  integrations: [icon()],
});
