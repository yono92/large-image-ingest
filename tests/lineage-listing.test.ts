import { readFile } from "node:fs/promises";
import { join } from "node:path";
import Ajv2020 from "ajv/dist/2020";
import { describe, expect, it } from "vitest";
import { attachDerivative, validateManifestDerivatives } from "../src/derivatives";
import {
  DATASET_LISTING_SCHEMA_VERSION,
  createDatasetListing,
  createLabelReferenceDerivative,
  createModelOutputDerivative,
  createPatchDerivative,
  serializeDatasetListingRecord,
  type DatasetListingItem,
  type DatasetListingRecord,
  type DatasetListingSummary,
  type PatchLineage
} from "../src/lineage";
import { createManifest } from "../src/manifest";
import type { IngestManifest } from "../src/types";

const verified = { ok: true, issues: [] };
const failed = { ok: false, issues: [{ code: "verification.checksum_mismatch" as const, message: "mismatch", severity: "error" as const }] };

async function inspectionManifest(content: string, options: { checksum?: false } = {}) {
  return createManifest(new File([content], "wafer.tif", { type: "image/tiff" }), {
    ...options,
    image: { format: "tiff", width: 4096, height: 4096 },
    storage: { kind: "s3", label: "fab-a", locationHint: `originals/${content}.tif` }
  });
}

function withLineage(manifest: IngestManifest): IngestManifest {
  let next = attachDerivative(manifest, createPatchDerivative({
    manifest,
    id: "patch-1",
    status: "created",
    region: { x: 1024, y: 2048, width: 512, height: 512 },
    width: 512,
    height: 512
  }));
  next = attachDerivative(next, createModelOutputDerivative({
    manifest: next,
    id: "output-1",
    status: "created",
    input: { derivativeId: "patch-1" },
    model: { name: "defect-net", version: "3.2.0" },
    summary: { classes: [{ label: "scratch", count: 2, maxScore: 0.91 }] },
    storage: { kind: "object", locationHint: "predictions/output-1.json" }
  }));
  return attachDerivative(next, createLabelReferenceDerivative({
    manifest: next,
    id: "labels-1",
    status: "created",
    input: { derivativeId: "patch-1" },
    labelSet: { name: "fab-a-defects", version: "7" }
  }));
}

async function collect(items: DatasetListingItem[] | AsyncIterable<DatasetListingItem>, options?: { includeUnverified?: boolean }) {
  const records: DatasetListingRecord[] = [];
  const listing = createDatasetListing(items, options);
  for (;;) {
    const next = await listing.next();
    if (next.done) {
      return { records, summary: next.value as DatasetListingSummary };
    }
    records.push(next.value);
  }
}

describe("dataset listing", () => {
  it("lists only verified originals and reports every exclusion", async () => {
    const a = await inspectionManifest("a");
    const b = await inspectionManifest("b");
    const c = await inspectionManifest("c");
    const d = await inspectionManifest("a");
    const e = await inspectionManifest("e", { checksum: false });

    const { records, summary } = await collect([
      { manifest: a, verification: verified },
      { manifest: b },
      { manifest: c, verification: failed },
      { manifest: d, verification: verified },
      { manifest: e, verification: verified }
    ]);

    expect(records.map((record) => [record.manifestId, record.verification])).toEqual([[a.id, "verified"]]);
    expect(summary).toEqual({
      included: 1,
      excluded: { "checksum-missing": 1, "verification-failed": 1, unverified: 1, "lineage-invalid": 0 },
      duplicates: [{ manifestId: d.id, duplicateOf: a.id }]
    });
  });

  it("includes never-verified originals only on request and never failed ones", async () => {
    const b = await inspectionManifest("b");
    const c = await inspectionManifest("c");

    const { records, summary } = await collect([{ manifest: b }, { manifest: c, verification: failed }], { includeUnverified: true });

    expect(records.map((record) => record.verification)).toEqual(["unverified"]);
    expect(summary.excluded["verification-failed"]).toBe(1);
  });

  it("excludes originals whose derivatives or lineage are invalid", async () => {
    const manifest = withLineage(await inspectionManifest("a"));
    const tampered = structuredClone(manifest);
    (tampered.derivatives[0]!.metadata as { lineage: PatchLineage }).lineage.region.width = 99_999;

    const { summary } = await collect([{ manifest: tampered, verification: verified }]);

    expect(summary.excluded["lineage-invalid"]).toBe(1);
  });

  it("writes records that a generic JSON Schema validator accepts", async () => {
    const schema = JSON.parse(await readFile(join(process.cwd(), "schemas/dataset-listing.v1.schema.json"), "utf8"));
    const validate = new Ajv2020({ strict: true, allErrors: true }).compile(schema);
    const manifest = withLineage(await inspectionManifest("a"));

    const { records } = await collect([{ manifest, verification: verified }]);
    const lines = records.map(serializeDatasetListingRecord);

    expect(schema.properties.schemaVersion.const).toBe(DATASET_LISTING_SCHEMA_VERSION);
    expect(lines).toHaveLength(1);
    expect(lines[0]!.endsWith("\n")).toBe(true);
    for (const line of lines) {
      expect(validate(JSON.parse(line)), JSON.stringify(validate.errors)).toBe(true);
    }
    expect(lines[0]).not.toContain("wafer.tif");
  });

  it("traces a model output back to its region on the original", async () => {
    const manifest = withLineage(await inspectionManifest("a"));
    const { records } = await collect([{ manifest, verification: verified }]);
    const derivatives = new Map(records[0]!.derivatives.map((derivative) => [derivative.id, derivative]));

    const output = derivatives.get("output-1")!.lineage!;
    const input = output.type === "model-output" ? output.input : undefined;
    const patch = typeof input === "object" ? derivatives.get(input.derivativeId)!.lineage : undefined;

    expect(patch).toEqual({ schemaVersion: "large-image-ingest.lineage.v1", type: "patch", region: { x: 1024, y: 2048, width: 512, height: 512 } });
    expect(records[0]!.content).toEqual({ algorithm: "sha256", value: manifest.original.checksum!.value });
  });

  it("drops application keys inside lineage from the listing", async () => {
    const manifest = withLineage(await inspectionManifest("a"));
    const extended = structuredClone(manifest);
    (extended.derivatives[1]!.metadata as { lineage: Record<string, unknown> }).lineage.customerNote = "do not export";

    const { records } = await collect([{ manifest: extended, verification: verified }]);

    expect(JSON.stringify(records)).not.toContain("do not export");
  });

  it("accepts async sources", async () => {
    const manifest = await inspectionManifest("a");
    async function* source() {
      yield { manifest, verification: verified };
    }

    expect((await collect(source())).summary.included).toBe(1);
  });
});

describe("compatibility with released derivative handling", () => {
  it("keeps lineage through attachDerivative and passes core derivative validation", async () => {
    const manifest = withLineage(await inspectionManifest("a"));
    const reattached = attachDerivative(manifest, manifest.derivatives[0]!, { replaceExisting: true });

    expect(reattached.derivatives.map((derivative) => derivative.metadata)).toEqual(manifest.derivatives.map((derivative) => derivative.metadata));
    expect(validateManifestDerivatives(reattached)).toEqual({ ok: true, issues: [] });
  });
});
