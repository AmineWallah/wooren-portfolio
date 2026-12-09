import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { SOCIAL_PLATFORM_KEYS } from './config/socials';

const hexColor = z.string().regex(/^#[0-9a-fA-F]{3,8}$/, 'Use a hex color like #ffffff');

/** One file: src/content/settings/site.json (entry id "site"). Edited in Pages CMS. */
const settings = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/settings' }),
  schema: ({ image }) =>
    z.object({
      artistName: z.string(),
      wallpaper: image().optional(),
      backgroundColor: hexColor.default('#d9d4cc'),
      headerStyle: z.enum(['glass', 'solid', 'none']).default('glass'),
      lightboxBackground: hexColor.default('#ffffff'),
      navLabels: z.object({
        illustration: z.string(),
        characters: z.string(),
        sketches: z.string(),
        story: z.string(),
        shop: z.string(),
        project: z.string(),
        contact: z.string(),
      }),
      socials: z
        .array(
          z.object({
            platform: z.enum(SOCIAL_PLATFORM_KEYS),
            url: z.string().min(1),
          }),
        )
        .default([]),
      seoDescription: z.string().default(''),
      shareImage: image().optional(),
      showCredit: z.boolean().default(true),
    }),
});

/**
 * One file per gallery section: src/content/galleries/<section>.json (entry id = section key).
 * The `items` array order IS the display order; the CMS edits it as a drag-and-drop list.
 */
const galleries = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/galleries' }),
  schema: ({ image }) =>
    z.object({
      items: z
        .array(
          z.object({
            image: image(),
            title: z.string().min(1),
            alt: z.string().optional(),
            hidden: z.boolean().optional(),
          }),
        )
        .default([]),
    }),
});

/**
 * Single pages edited in the CMS: src/content/pages/<page>.md (entry id = file name).
 * The Markdown body holds the long text (rich-text in the CMS).
 */
const pages = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/pages' }),
  schema: ({ image }) =>
    z.object({
      portrait: image().optional(),
      aboutHeading: z.string().default('About:'),
      name: z.string().optional(),
      inquiriesHeading: z.string().default('Inquiries:'),
      inquiriesIntro: z.string().default(''),
    }),
});

export const collections = { settings, galleries, pages };
