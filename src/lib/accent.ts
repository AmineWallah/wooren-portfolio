/**
 * Build-time "paper" tint: a near-white that carries a hint of the wallpaper's main accent hue.
 *
 * Pixels are converted to OKLab (perceptual color space) and their hue directions are averaged,
 * weighted by chroma, so colorful accents count more than greys. The result keeps that hue at a
 * fixed high lightness and a tiny chroma, which keeps it readable on any wallpaper.
 */
import sharp from 'sharp';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const SETTINGS_FILE = path.resolve('src/content/settings/site.json');
const TINT_LIGHTNESS = 0.968; // OKLab L (0..1): very light
const MAX_TINT_CHROMA = 0.015; // cap so it never reads as "colored"
const NEUTRAL = '#f7f6f3';

type Lab = { L: number; a: number; b: number };

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

function rgbToOklab(r8: number, g8: number, b8: number): Lab {
  const r = toLinear(r8 / 255);
  const g = toLinear(g8 / 255);
  const b = toLinear(b8 / 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return {
    L: 0.2104542553 * l + 0.7936285386 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  };
}

function oklabToHex({ L, a, b }: Lab): string {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const rgb = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return (
    '#' +
    rgb
      .map((c) => Math.round(Math.min(1, Math.max(0, toGamma(c))) * 255))
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

/** Tint for one image file. Exported for testing. */
export async function tintFromImageFile(file: string): Promise<string> {
  const { data, info } = await sharp(file)
    .resize(48, 48, { fit: 'inside' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  let sumA = 0;
  let sumB = 0;
  let sumW = 0;
  let sumChroma = 0;
  const pixels = info.width * info.height;

  for (let i = 0; i < data.length; i += info.channels) {
    const { a, b } = rgbToOklab(data[i], data[i + 1], data[i + 2]);
    const chroma = Math.hypot(a, b);
    const weight = chroma * chroma; // favor saturated accents over greys
    sumA += a * weight;
    sumB += b * weight;
    sumW += weight;
    sumChroma += chroma;
  }

  if (sumW < 1e-9) return NEUTRAL;
  const hue = Math.atan2(sumB, sumA);
  const chroma = Math.min(MAX_TINT_CHROMA, (sumChroma / pixels) * 0.3);
  return oklabToHex({ L: TINT_LIGHTNESS, a: chroma * Math.cos(hue), b: chroma * Math.sin(hue) });
}

let cached: Promise<string> | null = null;

/** Tint for the current wallpaper (read from settings), computed once per build. */
export function getWallpaperTint(): Promise<string> {
  cached ??= (async () => {
    try {
      const settings = JSON.parse(await readFile(SETTINGS_FILE, 'utf8')) as { wallpaper?: string };
      if (!settings.wallpaper) return NEUTRAL;
      return await tintFromImageFile(path.resolve(path.dirname(SETTINGS_FILE), settings.wallpaper));
    } catch {
      return NEUTRAL;
    }
  })();
  return cached;
}
