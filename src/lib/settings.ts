import { getEntry } from 'astro:content';

/** The single site settings entry. Throws at build time if it's missing. */
export async function getSettings() {
  const entry = await getEntry('settings', 'site');
  if (!entry) throw new Error('Missing settings entry "site" in src/content/settings/site.json');
  return entry.data;
}

export type Settings = Awaited<ReturnType<typeof getSettings>>;
