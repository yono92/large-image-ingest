import { createHash } from "node:crypto";
import { createDatasetListing, createPatchDerivative } from "../src/lineage.js";
import { attachDerivative } from "../src/derivatives.js";
import { createManifest } from "../src/manifest.js";
import type { IngestManifest } from "../src/types.js";

// SC-003: exporting 50,000 originals must grow the heap by less than 64 MB while the listing is live.
const ORIGINALS = 50_000;
const LIMIT_BYTES = 64 * 1024 * 1024;

function collect(): number {
  const gc = (globalThis as { gc?: () => void }).gc;
  if (!gc) throw new Error("Run with node --expose-gc.");
  gc();
  return process.memoryUsage().heapUsed;
}

function* manifests(template: IngestManifest): Generator<{ manifest: IngestManifest; verification: { ok: true; issues: [] } }> {
  for (let index = 0; index < ORIGINALS; index += 1) {
    const manifest = structuredClone(template);
    const value = createHash("sha256").update(String(index)).digest("hex");
    manifest.id = `manifest-${index}`;
    manifest.original.checksum!.value = value;
    // Keep the patch's recorded source identity current, or core validation reports it as stale.
    manifest.derivatives[0]!.sourceIdentity!.manifestId = manifest.id;
    manifest.derivatives[0]!.sourceIdentity!.checksum!.value = value;
    yield { manifest, verification: { ok: true, issues: [] } };
  }
}

async function main() {
  const base = await createManifest(new File(["synthetic"], "synthetic.tif", { type: "image/tiff" }), {
    image: { format: "tiff", width: 4096, height: 4096 },
    storage: { kind: "s3", locationHint: "originals/synthetic.tif" }
  });
  const template = attachDerivative(base, createPatchDerivative({ manifest: base, status: "created", region: { x: 0, y: 0, width: 512, height: 512 } }));

  const before = collect();
  const listing = createDatasetListing(manifests(template));
  for (let index = 0; index < ORIGINALS; index += 1) {
    const next = await listing.next();
    if (next.done) throw new Error(`Listing ended after ${index} records.`);
  }
  const growth = collect() - before;
  const summary = await listing.next();

  process.stdout.write(`Listed ${ORIGINALS} originals; heap growth ${(growth / 1024 / 1024).toFixed(1)} MB (limit 64 MB).\n`);
  if (!summary.done || summary.value.included !== ORIGINALS) throw new Error("Unexpected listing summary.");
  if (growth >= LIMIT_BYTES) process.exitCode = 1;
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
