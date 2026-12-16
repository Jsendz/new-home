import type { SanityClient } from "@sanity/client";
import { WATERMARK_SOURCE, watermarkForStorage } from "@/lib/watermark";

// Replaces a property's mainImage and gallery photos with copies that have
// the logo stamped in, keeping a reference to each unwatermarked original
// (`original` field) so they can be re-processed if the logo ever changes.
// Safe to run repeatedly: an already-stamped photo is skipped, and an
// original that was stamped before reuses that same stamped asset.

interface AssetInfo {
  _id: string;
  url: string;
  source?: { name?: string; id?: string };
}

interface PropertyImages {
  _id: string;
  _rev: string;
  mainImage?: { asset?: AssetInfo };
  gallery?: { _key: string; asset?: AssetInfo }[];
}

export interface WatermarkResult {
  processed: number;
  alreadyDone: number;
  conflict: boolean;
}

const CONCURRENCY = 2;

const ref = (id: string) => ({ _type: "reference", _ref: id });

function needsStamp(asset?: AssetInfo): asset is AssetInfo {
  return Boolean(asset?._id) && asset!.source?.name !== WATERMARK_SOURCE;
}

async function stampedAssetFor(client: SanityClient, original: AssetInfo, logoSvg: string): Promise<string> {
  const existing = await client.fetch<string | null>(
    `*[_type == "sanity.imageAsset" && source.name == $name && source.id == $id][0]._id`,
    { name: WATERMARK_SOURCE, id: original._id }
  );
  if (existing) return existing;

  const res = await fetch(original.url);
  if (!res.ok) throw new Error(`Couldn't download ${original._id} (${res.status})`);
  const stamped = await watermarkForStorage(Buffer.from(await res.arrayBuffer()), logoSvg);

  const asset = await client.assets.upload("image", stamped, {
    filename: `watermarked-${original._id}.jpg`,
    source: { name: WATERMARK_SOURCE, id: original._id },
  });
  return asset._id;
}

export async function watermarkPropertyImages(
  client: SanityClient,
  documentId: string,
  logoSvg: string
): Promise<WatermarkResult> {
  const doc = await client.fetch<PropertyImages | null>(
    `*[_id == $id][0]{
      _id, _rev,
      mainImage{ asset->{_id, url, source} },
      gallery[]{ _key, asset->{_id, url, source} }
    }`,
    { id: documentId }
  );
  if (!doc) return { processed: 0, alreadyDone: 0, conflict: false };

  type Job = { path: string; original: AssetInfo };
  const jobs: Job[] = [];
  let alreadyDone = 0;

  if (doc.mainImage?.asset) {
    if (needsStamp(doc.mainImage.asset)) jobs.push({ path: "mainImage", original: doc.mainImage.asset });
    else alreadyDone += 1;
  }
  for (const item of doc.gallery ?? []) {
    if (!item.asset) continue;
    if (needsStamp(item.asset)) jobs.push({ path: `gallery[_key=="${item._key}"]`, original: item.asset });
    else alreadyDone += 1;
  }
  if (jobs.length === 0) return { processed: 0, alreadyDone, conflict: false };

  const stampedIds: string[] = new Array(jobs.length);
  for (let i = 0; i < jobs.length; i += CONCURRENCY) {
    await Promise.all(
      jobs.slice(i, i + CONCURRENCY).map(async (job, j) => {
        stampedIds[i + j] = await stampedAssetFor(client, job.original, logoSvg);
      })
    );
  }

  const fields: Record<string, unknown> = {};
  jobs.forEach((job, i) => {
    fields[`${job.path}.asset`] = ref(stampedIds[i]);
    fields[`${job.path}.original`] = { _type: "image", asset: ref(job.original._id) };
  });

  try {
    // Pinned to the revision we read: if an editor changed the property in
    // the meantime, that change fires its own webhook and is handled there.
    await client.patch(doc._id).ifRevisionId(doc._rev).set(fields).commit();
  } catch (error) {
    if ((error as { statusCode?: number }).statusCode === 409) {
      return { processed: 0, alreadyDone, conflict: true };
    }
    throw error;
  }

  return { processed: jobs.length, alreadyDone, conflict: false };
}
