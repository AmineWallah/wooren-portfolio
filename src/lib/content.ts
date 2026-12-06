import { getEntry } from 'astro:content';
import type { ImageMetadata } from 'astro';

export type GalleryKey = 'illustration';

export type Piece = {
  /** Stable, URL-safe id derived from the title (deduplicated). Used for lightbox deep links. */
  slug: string;
  title: string;
  alt: string;
  image: ImageMetadata;
};

const slugify = (text: string) =>
  text
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'piece';

/** Visible pieces of a gallery, in the order set in the CMS. */
export async function getPieces(gallery: GalleryKey): Promise<Piece[]> {
  const entry = await getEntry('galleries', gallery);
  if (!entry) return [];

  const seen = new Map<string, number>();
  return entry.data.items
    .filter((item) => !item.hidden)
    .map((item) => {
      const base = slugify(item.title);
      const count = (seen.get(base) ?? 0) + 1;
      seen.set(base, count);
      return {
        slug: count === 1 ? base : `${base}-${count}`,
        title: item.title,
        alt: item.alt?.trim() || item.title,
        image: item.image,
      };
    });
}
