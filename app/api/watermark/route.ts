import { watermarkForServing } from "@/lib/watermark";

// Fallback for property photos that haven't been watermarked at the source
// yet (see lib/property-watermarking.ts): bakes the logo into the served
// bytes on the fly. Only ever fetches from Sanity's own CDN — `src` is not a
// general-purpose proxy.
const ALLOWED_HOST = "cdn.sanity.io";

export const revalidate = false;

// Fetched over HTTP (not read from disk) because files under /public aren't
// guaranteed to be in the serverless function's filesystem on Vercel.
// Cached per warm instance.
let cachedLogoSvg: string | null = null;

async function getLogoSvgText(request: Request): Promise<string> {
  if (cachedLogoSvg) return cachedLogoSvg;
  const res = await fetch(new URL("/logo.svg", request.url));
  if (!res.ok) throw new Error(`Failed to fetch logo.svg (${res.status})`);
  cachedLogoSvg = await res.text();
  return cachedLogoSvg;
}

export async function GET(request: Request) {
  const src = new URL(request.url).searchParams.get("src");
  if (!src) return new Response("Missing src", { status: 400 });

  let sourceUrl: URL;
  try {
    sourceUrl = new URL(src);
  } catch {
    return new Response("Invalid src", { status: 400 });
  }
  if (sourceUrl.hostname !== ALLOWED_HOST) {
    return new Response("Source not allowed", { status: 400 });
  }

  const upstream = await fetch(sourceUrl.toString());
  if (!upstream.ok) return new Response("Upstream fetch failed", { status: 502 });
  const originalBuffer = Buffer.from(await upstream.arrayBuffer());

  try {
    const watermarked = await watermarkForServing(originalBuffer, await getLogoSvgText(request));
    return new Response(new Uint8Array(watermarked), {
      headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable" },
    });
  } catch (error) {
    console.error("Watermarking failed, serving original image:", error);
    return new Response(new Uint8Array(originalBuffer), {
      headers: {
        "Content-Type": upstream.headers.get("Content-Type") || "image/jpeg",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  }
}
