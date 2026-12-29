import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { SOCIAL_PLATFORM_KEYS } from './config/socials';

const HEX = /^#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/;
/** Hex color that falls back to a default instead of failing the build on a CMS typo. */
const hexColor = (fallback: string) =>
  z.string().regex(HEX).catch(fallback).default(fallback);
/** Optional hex color: empty or invalid -> undefined. */
const optionalHex = z.string().regex(HEX).optional().catch(undefined);

/** One file: src/content/settings/site.json (entry id "site"). Edited in Pages CMS. */
const settings = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/settings' }),
  schema: ({ image }) =>
    z.object({
      artistName: z.string(),
      wallpaper: image().optional(),
      backgroundColor: hexColor('#d9d4cc'),
      /** Reading-panel color. Empty = automatic near-white tinted from the wallpaper. */
      panelColor: optionalHex,
      headerStyle: z.enum(['glass', 'solid', 'none']).catch('glass').default('glass'),
      lightboxBackground: hexColor('#ffffff'),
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
      /** Text on sections that aren't ready yet (Shop, Project). */
      wipMessage: z.string().catch('').default(''),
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

/**
 * Character sheets: src/content/characters/characters.json (entry id "characters").
 * `items` order = display order (alternating image left/right).
 */
const characters = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/characters' }),
  schema: ({ image }) =>
    z.object({
      items: z
        .array(
          z.object({
            image: image(),
            name: z.string().min(1),
            subtitle: z.string().optional(),
            description: z.string().optional(),
            alt: z.string().optional(),
            hidden: z.boolean().optional(),
          }),
        )
        .default([]),
    }),
});

/**
 * Stories: src/content/stories/stories.json (entry id "stories").
 * Each story has an ordered list of pages; the cover defaults to page 1.
 */
const stories = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/stories' }),
  schema: ({ image }) =>
    z.object({
      items: z
        .array(
          z.object({
            title: z.string().min(1),
            cover: image().optional(),
            description: z.string().optional(),
            pages: z.array(z.object({ image: image(), alt: z.string().optional() })).default([]),
            hidden: z.boolean().optional(),
          }),
        )
        .default([]),
    }),
});

export const collections = { settings, galleries, pages, characters, stories };
