// Marks image assets that already have the logo stamped in (stored as the
// asset's `source.name`). Kept apart from lib/watermark.ts, which pulls in
// sharp, so browser code can import it.
export const WATERMARK_SOURCE = "sweethome-watermark";
