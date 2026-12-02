/**
 * Supported social platforms. Keys are what the CMS stores; must match the
 * `platform` select options in .pages.yml.
 */
export const SOCIAL_PLATFORMS = {
  x: { label: 'X', icon: 'simple-icons:x' },
  bluesky: { label: 'Bluesky', icon: 'simple-icons:bluesky' },
  instagram: { label: 'Instagram', icon: 'simple-icons:instagram' },
  furaffinity: { label: 'Fur Affinity', icon: 'simple-icons:furaffinity' },
  tumblr: { label: 'Tumblr', icon: 'simple-icons:tumblr' },
  kofi: { label: 'Ko-fi', icon: 'simple-icons:kofi' },
  patreon: { label: 'Patreon', icon: 'simple-icons:patreon' },
  youtube: { label: 'YouTube', icon: 'simple-icons:youtube' },
  weibo: { label: 'Weibo', icon: 'simple-icons:sinaweibo' },
  bilibili: { label: 'Bilibili', icon: 'simple-icons:bilibili' },
  email: { label: 'Email', icon: 'lucide:mail' },
  link: { label: 'Website', icon: 'lucide:link' },
} as const;

export type SocialPlatform = keyof typeof SOCIAL_PLATFORMS;
export const SOCIAL_PLATFORM_KEYS = Object.keys(SOCIAL_PLATFORMS) as [SocialPlatform, ...SocialPlatform[]];
