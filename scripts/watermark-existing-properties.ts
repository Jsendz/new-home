// One-time (and safe to re-run) pass that stamps the logo into every
// property's photos already in Sanity, the same way the publish webhook does
// for new ones.
//
//   npx tsx scripts/watermark-existing-properties.ts --dry-run   # list only
//   npx tsx scripts/watermark-existing-properties.ts             # apply
//
// Needs NEXT_PUBLIC_SANITY_PROJECT_ID, NEXT_PUBLIC_SANITY_DATASET and a
// write-enabled SANITY_API_TOKEN in .env.local.
import fs from "fs";
import path from "path";

import { createClient } from "@sanity/client";
import { WATERMARK_SOURCE } from "@/lib/watermark";
import { watermarkPropertyImages } from "@/lib/property-watermarking";

process.loadEnvFile(path.join(process.cwd(), ".env.local"));

const dryRun = process.argv.includes("--dry-run");

const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET,
  apiVersion: "2024-01-01",
  token: process.env.SANITY_API_TOKEN,
  useCdn: false,
});

async function main() {
  const logoSvg = fs.readFileSync(path.join(process.cwd(), "public", "logo.svg"), "utf8");

  // Published properties and any open drafts, so an editor's draft doesn't
  // still point at the unwatermarked photos.
  const properties = await client.fetch<
    { _id: string; title?: string; pending: number; done: number }[]
  >(
    `*[_type == "property"]{
      _id, title,
      "pending": count([mainImage, ...coalesce(gallery, [])][defined(asset) && asset->source.name != $name]),
      "done": count([mainImage, ...coalesce(gallery, [])][asset->source.name == $name])
    } | order(_id)`,
    { name: WATERMARK_SOURCE }
  );

  let total = 0;
  for (const p of properties) {
    const label = `${p.title ?? "(untitled)"} [${p._id}]`;
    if (p.pending === 0) {
      console.log(`✓ ${label}: nothing to do (${p.done} already stamped)`);
      continue;
    }
    if (dryRun) {
      console.log(`• ${label}: would stamp ${p.pending} photo(s)`);
      total += p.pending;
      continue;
    }
    const result = await watermarkPropertyImages(client, p._id, logoSvg);
    total += result.processed;
    console.log(
      result.conflict
        ? `! ${label}: edited while processing, skipped (re-run to retry)`
        : `✓ ${label}: stamped ${result.processed} photo(s)`
    );
  }

  console.log(dryRun ? `\nDry run: ${total} photo(s) would be stamped.` : `\nDone: ${total} photo(s) stamped.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
