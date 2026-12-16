import type { ImageLoader } from "next/image";
import { urlForImage, watermarkUrl } from "@/lib/sanity";
import { WATERMARK_SOURCE } from "@/lib/watermark-source";

// Property photos. Once a photo has the logo stamped in at the source
// (lib/property-watermarking.ts), it's served straight from Sanity's image
// CDN at exactly the size each screen needs, in AVIF/WebP, compressed once.
// Photos not stamped yet fall back to the on-the-fly /api/watermark route,
// so a listing photo is never shown without the logo.

export interface PropertyImageAsset {
  _id?: string;
  _ref?: string;
  url?: string;
  source?: { name?: string; id?: string };
  metadata?: { lqip?: string; dimensions?: { width: number; height: number } };
}

export interface PropertyImage {
  _key?: string;
  asset?: PropertyImageAsset;
  alt?: string;
  hotspot?: unknown;
  crop?: unknown;
}

export function hasImageAsset(image?: PropertyImage | null): image is PropertyImage {
  return Boolean(image?.asset?._id || image?.asset?._ref);
}

export function isStamped(image?: PropertyImage | null): boolean {
  return image?.asset?.source?.name === WATERMARK_SOURCE;
}

/** next/image loader for Sanity CDN URLs: Next chooses the width for each
 *  srcset entry; any crop's aspect ratio is kept and Sanity picks the best
 *  format the browser supports. */
export const sanityLoader: ImageLoader = ({ src, width, quality }) => {
  const url = new URL(src);
  const w = Number(url.searchParams.get("w"));
  const h = Number(url.searchParams.get("h"));
  url.searchParams.set("w", String(width));
  if (w && h) url.searchParams.set("h", String(Math.round((width * h) / w)));
  url.searchParams.set("q", String(quality ?? 80));
  url.searchParams.set("auto", "format");
  return url.toString();
};

export interface PropertyImageProps {
  src: string;
  loader?: ImageLoader;
  placeholder?: "blur";
  blurDataURL?: string;
}

/** Props to spread onto <Image>. `height` crops to that aspect ratio
 *  (respecting the editor's hotspot); omit it to keep the whole photo. */
export function propertyImageProps(image: PropertyImage, size: { width: number; height?: number }): PropertyImageProps {
  // The builder is immutable: each call returns a new one.
  let builder = urlForImage(image as never).width(size.width);
  if (size.height) builder = builder.height(size.height);
  const url = builder.url();

  const lqip = image.asset?.metadata?.lqip;
  const blur = lqip ? { placeholder: "blur" as const, blurDataURL: lqip } : {};

  return isStamped(image) ? { src: url, loader: sanityLoader, ...blur } : { src: watermarkUrl(url), ...blur };
}
