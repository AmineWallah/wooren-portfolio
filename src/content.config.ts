import { defineCollection } from 'astro:content';
import { file } from 'astro/loaders';
import { z } from 'astro/zod';
import { SOCIAL_PLATFORM_KEYS } from './config/socials';

const hexColor = z.string().regex(/^#[0-9a-fA-F]{3,8}$/, 'Use a hex color like #ffffff');

const settings = defineCollection({
  loader: file('src/content/settings/site.json'),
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

export const collections = { settings };
