import { getImage } from 'astro:assets';
import type { Piece } from './content';
import { buildFullImage } from './images';

/** Serializable data the lightbox script needs for one image. */
export type LightboxItem = {
  slug: string;
  title: string;
  alt: string;
  full: { src: string; srcset: string; sizes: string; width: number; height: number };
  film: { src: string; width: number; height: number };
};

const FULL_WIDTHS = [1280, 1920, 2560];
const FULL_SIZES = '90vw';
/** Filmstrip thumbnails render 40px tall; 80px source covers 2x screens. */
const FILM_HEIGHT = 80;

export async function toLightboxItems(pieces: Piece[]): Promise<LightboxItem[]> {
  return Promise.all(
    pieces.map(async (piece) => {
      const { image } = piece;
      const maxWidth = Math.min(image.width, FULL_WIDTHS[FULL_WIDTHS.length - 1]);
      const widths = FULL_WIDTHS.filter((w) => w < maxWidth).concat(maxWidth);

      const filmHeight = Math.min(FILM_HEIGHT, image.height);
      const filmWidth = Math.round((image.width / image.height) * filmHeight);

      const [full, largest, film] = await Promise.all([
        getImage({ src: image, widths, format: 'webp', quality: 82 }),
        buildFullImage(image), // same URL as the gallery link, so it's shared in cache
        getImage({ src: image, width: filmWidth, height: filmHeight, format: 'webp', quality: 75 }),
      ]);

      return {
        slug: piece.slug,
        title: piece.title,
        alt: piece.alt,
        full: {
          src: largest,
          srcset: full.srcSet.attribute,
          sizes: FULL_SIZES,
          width: maxWidth,
          height: Math.round((image.height / image.width) * maxWidth),
        },
        film: { src: film.src, width: filmWidth / 2, height: filmHeight / 2 },
      };
    }),
  );
}

/** JSON for an inline <script type="application/json">, safe against "</script>" in titles. */
export function serializeForScript(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
