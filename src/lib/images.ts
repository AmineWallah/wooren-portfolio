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
