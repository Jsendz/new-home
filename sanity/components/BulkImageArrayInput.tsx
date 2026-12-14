import { useRef, useState } from "react";
import { Button, Card, Flex, Stack, Text } from "@sanity/ui";
import { insert, setIfMissing, useClient, type ArrayOfObjectsInputProps } from "sanity";

// Sanity's own Upload button on an image array only picks one file, and its
// multi-file drag-and-drop has been unreliable for editors. This adds a
// button that opens the normal file picker with multi-select, uploads every
// chosen image, and appends them to the array in the order they were picked.

const CONCURRENCY = 3;

function randomKey() {
  return Math.random().toString(36).slice(2, 14);
}

export default function BulkImageArrayInput(props: ArrayOfObjectsInputProps) {
  const { onChange, readOnly, renderDefault } = props;
  const client = useClient({ apiVersion: "2024-01-01" });
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleFiles(fileList: FileList | null) {
    const files = Array.from(fileList ?? []).filter((f) => f.type.startsWith("image/"));
    if (inputRef.current) inputRef.current.value = "";
    if (files.length === 0) return;

    setError(null);
    setProgress({ done: 0, total: files.length });

    const assetIds: (string | null)[] = new Array(files.length).fill(null);
    let failed = 0;

    for (let i = 0; i < files.length; i += CONCURRENCY) {
      const batch = files.slice(i, i + CONCURRENCY);
      await Promise.all(
        batch.map(async (file, j) => {
          try {
            const asset = await client.assets.upload("image", file, { filename: file.name });
            assetIds[i + j] = asset._id;
          } catch {
            failed += 1;
          } finally {
            setProgress((p) => (p ? { ...p, done: p.done + 1 } : p));
          }
        })
      );
    }

    const items = assetIds
      .filter((id): id is string => id !== null)
      .map((id) => ({
        _type: "image",
        _key: randomKey(),
        asset: { _type: "reference", _ref: id },
      }));

    if (items.length > 0) {
      onChange([setIfMissing([]), insert(items, "after", [-1])]);
    }

    setProgress(null);
    if (failed > 0) setError(`${failed} of ${files.length} images failed to upload. Try those again.`);
  }

  const uploading = progress !== null;

  return (
    <Stack space={3}>
      <Card padding={3} radius={2} tone="primary" border>
        <Flex align="center" gap={3} wrap="wrap">
          <Button
            text={uploading ? `Uploading ${progress.done} / ${progress.total}…` : "Upload multiple images"}
            tone="primary"
            mode="default"
            disabled={readOnly || uploading}
            onClick={() => inputRef.current?.click()}
          />
          <Text size={1} muted>
            Select as many photos as you like in the file picker.
          </Text>
        </Flex>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          style={{ display: "none" }}
          onChange={(e) => handleFiles(e.target.files)}
        />
      </Card>
      {error && (
        <Card padding={3} radius={2} tone="critical" border>
          <Text size={1}>{error}</Text>
        </Card>
      )}
      {renderDefault(props)}
    </Stack>
  );
}
