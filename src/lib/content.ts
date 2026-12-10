import { getEntry } from 'astro:content';
import type { ImageMetadata } from 'astro';

export type GalleryKey = 'illustration' | 'sketches';

export type Piece = {
  /** Stable, URL-safe id derived from the title (deduplicated). Used for lightbox deep links. */
  slug: string;
  title: string;
  alt: string;
  image: ImageMetadata;
};

export const slugify = (text: string) =>
  text
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'piece';

/** Gives each title a URL-safe slug, adding -2, -3... for duplicates. */
function makeSlugger() {
  const seen = new Map<string, number>();
  return (title: string) => {
    const base = slugify(title);
    const count = (seen.get(base) ?? 0) + 1;
    seen.set(base, count);
    return count === 1 ? base : `${base}-${count}`;
  };
}

/** Visible pieces of a gallery, in the order set in the CMS. */
export async function getPieces(gallery: GalleryKey): Promise<Piece[]> {
  const entry = await getEntry('galleries', gallery);
  if (!entry) return [];

  const slugFor = makeSlugger();
  return entry.data.items
    .filter((item) => !item.hidden)
    .map((item) => ({
      slug: slugFor(item.title),
      title: item.title,
      alt: item.alt?.trim() || item.title,
      image: item.image,
    }));
}

export type Character = Piece & {
  subtitle?: string;
  /** Paragraphs (split on blank lines); each paragraph keeps its single line breaks. */
  paragraphs: string[][];
};

/** Visible characters in CMS order. They're also Pieces, so they can feed the lightbox. */
export async function getCharacters(): Promise<Character[]> {
  const entry = await getEntry('characters', 'characters');
  if (!entry) return [];

  const slugFor = makeSlugger();
  return entry.data.items
    .filter((item) => !item.hidden)
    .map((item) => ({
      slug: slugFor(item.name),
      title: item.name,
      alt: item.alt?.trim() || item.name,
      image: item.image,
      subtitle: item.subtitle?.trim() || undefined,
      paragraphs: (item.description ?? '')
        .split(/\n\s*\n/)
        .map((p) => p.split('\n').map((line) => line.trim()).filter(Boolean))
        .filter((lines) => lines.length > 0),
    }));
}
