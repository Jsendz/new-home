import sharp from "sharp";

// Shared logo-watermark compositing, used in two places:
//  - storage: stamped once onto a full-resolution original and saved back to
//    Sanity, so the Sanity image CDN can serve every size and format directly.
//  - serving: the /api/watermark fallback, for images not yet processed.

export { WATERMARK_SOURCE } from "@/lib/watermark-source";

const LOGO_OPACITY = 0.75;

async function rasterizeLogo(svgText: string, size: number) {
  // logo.svg has no transparency of its own, so wrap it in a semi-opaque
  // group before rasterizing — the fade ends up in the PNG's alpha channel.
  const withOpacity = svgText
    .replace(/(<svg[^>]*>)/, `$1<g opacity="${LOGO_OPACITY}">`)
    .replace(/(<\/svg>)/, `</g>$1`);
  return sharp(Buffer.from(withOpacity), { density: 300 }).resize(size, size).png().toBuffer();
}

/** On-the-fly fallback: logo hugs the bottom-right corner of an image that's
 *  already been cropped to its final size. */
export async function watermarkForServing(input: Buffer, logoSvg: string): Promise<Buffer> {
  const image = sharp(input);
  const { width = 900, height = 600 } = await image.metadata();
  const size = Math.max(24, Math.round(width * 0.11));
  const pad = Math.round(width * 0.025);
  const mark = await rasterizeLogo(logoSvg, size);
  return image
    .composite([{ input: mark, top: Math.max(0, height - size - pad), left: Math.max(0, width - size - pad) }])
    .webp({ quality: 82 })
    .toBuffer();
}

/** Stamped once onto the full-resolution original before it's stored. The
 *  site later crops these (e.g. 1200×700 heroes, 800×540 cards), so the logo
 *  sits further in from the bottom than the serving version to survive the
 *  usual top/bottom trim of a 3:2 photo. */
export async function watermarkForStorage(input: Buffer, logoSvg: string): Promise<Buffer> {
  // Apply EXIF orientation first: output drops metadata, so a phone photo
  // stored sideways-with-a-rotation-flag would otherwise come out sideways.
  const oriented = await sharp(input).rotate().toBuffer();
  const image = sharp(oriented);
  const { width = 1200, height = 800 } = await image.metadata();
  const size = Math.max(32, Math.round(width * 0.1));
  const insetRight = Math.round(width * 0.04);
  const insetBottom = Math.round(height * 0.1);
  const mark = await rasterizeLogo(logoSvg, size);
  return image
    .composite([
      {
        input: mark,
        top: Math.max(0, height - size - insetBottom),
        left: Math.max(0, width - size - insetRight),
      },
    ])
    .jpeg({ quality: 90, mozjpeg: true, chromaSubsampling: "4:4:4" })
    .toBuffer();
}
