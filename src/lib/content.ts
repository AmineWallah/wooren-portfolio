import { getEntry } from 'astro:content';
import type { ImageMetadata } from 'astro';

/** Gallery-format sections. 'characters' reads src/content/characters, the others src/content/galleries. */
export type GalleryKey = 'illustration' | 'sketches' | 'characters';

export type Piece = {
  /** Stable, URL-safe id derived from the title (deduplicated). Used for lightbox deep links. */
  slug: string;
  title: string;
  alt: string;
  image: ImageMetadata;
  /** Lightbox set this piece opens (default "main"), and its index in that set (default: grid position). */
  lightboxGroup?: string;
  lightboxIndex?: number;
  /** Link target instead of the full image; also followed on mobile (e.g. a story's own page). */
  href?: string;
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
  if (gallery === 'characters') return getCharacterPieces();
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

/** Characters in CMS order (name = title). Extra fields like subtitle/description are kept in the data but unused. */
async function getCharacterPieces(): Promise<Piece[]> {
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
    }));
}

export type Story = {
  slug: string;
  title: string;
  description?: string;
  /** Cover as a grid piece: opens this story's own lightbox set at page 1. */
  cover: Piece;
  /** Pages in reading order (their own lightbox set, group = story slug). */
  pages: Piece[];
};

/** Visible stories in CMS order, each with its pages. */
export async function getStories(): Promise<Story[]> {
  const entry = await getEntry('stories', 'stories');
  if (!entry) return [];

  const slugFor = makeSlugger();
  return entry.data.items
    .filter((story) => !story.hidden && story.pages.length > 0)
    .map((story) => {
      const slug = slugFor(story.title);
      const pages: Piece[] = story.pages.map((page, i) => ({
        slug: `${slug}-page-${i + 1}`,
        title: `${story.title}, page ${i + 1}`,
        alt: page.alt?.trim() || `${story.title}, page ${i + 1}`,
        image: page.image,
        lightboxGroup: slug,
        lightboxIndex: i,
      }));
      return {
        slug,
        title: story.title,
        description: story.description?.trim() || undefined,
        cover: {
          slug,
          title: story.title,
          alt: `${story.title} (cover)`,
          image: story.cover ?? story.pages[0].image,
          lightboxGroup: slug,
          lightboxIndex: 0,
        },
        pages,
      };
    });
}
