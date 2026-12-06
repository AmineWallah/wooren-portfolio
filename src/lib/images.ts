import { getImage } from 'astro:assets';
import type { ImageMetadata } from 'astro';

export type WallpaperSources = {
  /** Used for viewports up to 1920px wide at 1x. */
  standard: { avif: string; webp: string };
  /** Used for wider viewports and high-DPI screens. */
  large: { avif: string; webp: string };
};

/** Never upscale: cap a requested width at the original's width. */
const capWidth = (img: ImageMetadata, width: number) => Math.min(width, img.width);

/** Optimized wallpaper variants (AVIF + WebP at two sizes). */
export async function buildWallpaper(src: ImageMetadata): Promise<WallpaperSources> {
  const variant = async (width: number) => {
    const w = capWidth(src, width);
    const [avif, webp] = await Promise.all([
      getImage({ src, width: w, format: 'avif', quality: 60 }),
      getImage({ src, width: w, format: 'webp', quality: 72 }),
    ]);
    return { avif: avif.src, webp: webp.src };
  };
  const [standard, large] = await Promise.all([variant(1920), variant(2560)]);
  return { standard, large };
}

/** Responsive widths for gallery thumbnails (desktop ~1/3 viewport, mobile full width). */
export const THUMB_WIDTHS = [400, 800, 1200];
export const THUMB_SIZES = '(min-width: 769px) 30vw, 100vw';

/** Large single file for the no-JS link target (and later the lightbox). */
export async function buildFullImage(src: ImageMetadata) {
  const img = await getImage({ src, width: capWidth(src, 2560), format: 'webp', quality: 82 });
  return img.src;
}
