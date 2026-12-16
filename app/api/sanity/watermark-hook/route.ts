import { isValidSignature, SIGNATURE_HEADER_NAME } from "@sanity/webhook";
import { sanityClient } from "@/lib/sanity";
import { watermarkPropertyImages } from "@/lib/property-watermarking";

// Called by a Sanity webhook whenever a property is published. Stamps the
// logo into any photos that don't have it yet (see
// lib/property-watermarking.ts). Our own patch re-triggers the webhook once,
// which then finds nothing left to do.

export const maxDuration = 300;

let cachedLogoSvg: string | null = null;

async function getLogoSvgText(request: Request): Promise<string> {
  if (cachedLogoSvg) return cachedLogoSvg;
  const res = await fetch(new URL("/logo.svg", request.url));
  if (!res.ok) throw new Error(`Failed to fetch logo.svg (${res.status})`);
  cachedLogoSvg = await res.text();
  return cachedLogoSvg;
}

export async function POST(request: Request) {
  const secret = process.env.SANITY_WEBHOOK_SECRET;
  if (!secret) {
    console.error("SANITY_WEBHOOK_SECRET is not configured");
    return new Response("Webhook not configured", { status: 500 });
  }

  const body = await request.text();
  const signature = request.headers.get(SIGNATURE_HEADER_NAME) ?? "";
  if (!(await isValidSignature(body, signature, secret))) {
    return new Response("Invalid signature", { status: 401 });
  }

  let documentId: unknown;
  try {
    documentId = JSON.parse(body)?._id;
  } catch {
    return new Response("Invalid body", { status: 400 });
  }
  if (typeof documentId !== "string" || documentId.startsWith("drafts.")) {
    return Response.json({ skipped: true });
  }

  const client = sanityClient.withConfig({ useCdn: false });
  try {
    const result = await watermarkPropertyImages(client, documentId, await getLogoSvgText(request));
    return Response.json(result);
  } catch (error) {
    console.error(`Watermarking ${documentId} failed:`, error);
    return new Response("Watermarking failed", { status: 500 });
  }
}
