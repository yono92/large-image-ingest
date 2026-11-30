import { describe, expect, it } from "vitest";
import { attachDerivative, createDerivativeReference } from "../src/derivatives";
import {
  createLabelReferenceDerivative,
  createModelOutputDerivative,
  createPatchDerivative,
  isLineageError,
  validateManifestLineage
} from "../src/lineage";
import { createManifest } from "../src/manifest";
import type { IngestManifest } from "../src/types";

async function createInspectionManifest(width: number | null = 4096, height: number | null = 4096) {
  return createManifest(new File(["inspection-data"], "wafer-aoi-001.tif", { type: "image/tiff" }), {
    checksum: false,
    ...(width !== null && height !== null ? { image: { format: "tiff", width, height } } : {})
  });
}

function expectLineageError(action: () => unknown, code: string) {
  try {
    action();
  } catch (error) {
    expect(isLineageError(error)).toBe(true);
    expect((error as { code: string }).code).toBe(code);
    return;
  }
  throw new Error(`expected ${code}`);
}

async function withPatch(manifest?: IngestManifest) {
  const base = manifest ?? await createInspectionManifest();
  const patch = createPatchDerivative({
    manifest: base,
    id: "patch-1",
    status: "created",
    region: { x: 1024, y: 2048, width: 512, height: 512 },
    storage: { kind: "object", label: "patches", locationHint: "patches/patch-1.png" }
  });
  return attachDerivative(base, patch);
}

describe("patch regions", () => {
  it("records a region inside the original without changing the original", async () => {
    const manifest = await createInspectionManifest();
    const original = structuredClone(manifest.original);

    const attached = await withPatch(manifest);

    expect(attached.original).toEqual(original);
    expect(attached.derivatives[0]).toMatchObject({
      id: "patch-1",
      kind: "tile",
      metadata: { lineage: { type: "patch", region: { x: 1024, y: 2048, width: 512, height: 512 } } }
    });
    expect(validateManifestLineage(attached)).toEqual({ ok: true, issues: [] });
  });

  it("rejects regions outside the original or with invalid size", async () => {
    const manifest = await createInspectionManifest();
    const region = (x: number, width: number) => () => createPatchDerivative({ manifest, status: "created", region: { x, y: 0, width, height: 512 } });

    expectLineageError(region(3900, 512), "lineage.region.out_of_bounds");
    expectLineageError(region(0, 0), "lineage.region.invalid");
    expectLineageError(region(-1, 10), "lineage.region.invalid");
    expectLineageError(region(0.5, 10), "lineage.region.invalid");
  });

  it("stores the region with a warning when original dimensions are unknown", async () => {
    const manifest = await createInspectionManifest(null, null);
    const attached = attachDerivative(manifest, createPatchDerivative({
      manifest,
      id: "patch-unknown",
      status: "planned",
      region: { x: 0, y: 0, width: 99_999, height: 10 }
    }));

    const result = validateManifestLineage(attached);
    expect(result.ok).toBe(true);
    expect(result.issues).toEqual([expect.objectContaining({ code: "lineage.region.unchecked", severity: "warning", derivativeId: "patch-unknown" })]);
  });

  it("checks pyramid-level regions against a created tile pyramid", async () => {
    const manifest = await createInspectionManifest();
    const levelRegion = { x: 0, y: 0, width: 256, height: 256, level: 2 };

    expectLineageError(() => createPatchDerivative({ manifest, status: "created", region: levelRegion }), "lineage.level.unknown");

    const withPyramid = attachDerivative(manifest, createDerivativeReference({
      manifest,
      id: "pyramid",
      kind: "tile",
      status: "created",
      tilePyramid: { tileWidth: 256, tileHeight: 256, levels: [{ level: 2, width: 1024, height: 1024, columns: 4, rows: 4 }] }
    }));

    expect(createPatchDerivative({ manifest: withPyramid, status: "created", region: levelRegion }).metadata).toMatchObject({ lineage: { region: levelRegion } });
    expectLineageError(() => createPatchDerivative({ manifest: withPyramid, status: "created", region: { ...levelRegion, x: 900 } }), "lineage.region.out_of_bounds");
  });
});

describe("model outputs", () => {
  it("keeps outputs from two model versions for the same patch", async () => {
    let manifest = await withPatch();
    for (const version of ["3.2.0", "3.3.0"]) {
      manifest = attachDerivative(manifest, createModelOutputDerivative({
        manifest,
        id: `defects-${version}`,
        status: "created",
        input: { derivativeId: "patch-1" },
        model: { name: "defect-net", version },
        summary: { classes: [{ label: "scratch", count: 2, maxScore: 0.91 }, { label: "particle", count: 0 }] },
        storage: { kind: "object", locationHint: `predictions/${version}.json` }
      }));
    }

    expect(manifest.derivatives.map((derivative) => derivative.id)).toEqual(["patch-1", "defects-3.2.0", "defects-3.3.0"]);
    expect(manifest.derivatives[2]).toMatchObject({ kind: "custom", role: "model-output", metadata: { lineage: { input: { derivativeId: "patch-1" } } } });
    expect(validateManifestLineage(manifest).ok).toBe(true);
  });

  it("reports missing model fields, invalid summaries and unsupported inputs", async () => {
    let manifest = await withPatch();
    const output = (overrides: Partial<Parameters<typeof createModelOutputDerivative>[0]>) => () => createModelOutputDerivative({
      manifest,
      status: "created",
      input: "original",
      model: { name: "defect-net", version: "3.2.0" },
      ...overrides
    });

    expectLineageError(output({ model: { name: "defect-net", version: "" } }), "lineage.model.missing");
    expectLineageError(output({ model: { name: "x".repeat(129), version: "1" } }), "lineage.model.missing");
    expectLineageError(output({ model: { name: "net?token=abc", version: "1" } }), "lineage.value.unsafe");
    expectLineageError(output({ summary: { classes: Array.from({ length: 65 }, (_, index) => ({ label: `c${index}`, count: 1 })) } }), "lineage.summary.invalid");
    expectLineageError(output({ summary: { classes: [{ label: "scratch", count: 1, maxScore: 1.5 }] } }), "lineage.summary.invalid");
    expectLineageError(output({ summary: { classes: [{ label: "scratch", count: -1 }] } }), "lineage.summary.invalid");
    expectLineageError(output({ summary: { classes: [{ label: "scratch", count: 1 }, { label: "scratch", count: 2 }] } }), "lineage.summary.invalid");
    expectLineageError(output({ input: { derivativeId: "missing" } }), "lineage.input.missing");

    manifest = attachDerivative(manifest, output({ id: "output-1" })());
    expectLineageError(output({ input: { derivativeId: "output-1" } }), "lineage.input.unsupported");
  });
});

describe("label references", () => {
  it("keeps two label set versions for the same patch", async () => {
    let manifest = await withPatch();
    for (const version of ["7", "8"]) {
      manifest = attachDerivative(manifest, createLabelReferenceDerivative({
        manifest,
        id: `labels-${version}`,
        status: "created",
        input: { derivativeId: "patch-1" },
        labelSet: { name: "fab-a-defects", version },
        labelerRef: "annotator-17"
      }));
    }

    expect(manifest.derivatives.filter((derivative) => derivative.role === "label-reference")).toHaveLength(2);
    expect(validateManifestLineage(manifest).ok).toBe(true);
  });

  it("reports missing label set fields and invalid labeler references", async () => {
    const manifest = await withPatch();
    const label = (overrides: Partial<Parameters<typeof createLabelReferenceDerivative>[0]>) => () => createLabelReferenceDerivative({
      manifest,
      status: "created",
      input: "original",
      labelSet: { name: "fab-a-defects", version: "7" },
      ...overrides
    });

    expectLineageError(label({ labelSet: { name: "", version: "7" } }), "lineage.label_set.missing");
    expectLineageError(label({ labelerRef: "" }), "lineage.labeler.invalid");
    expectLineageError(label({ labelerRef: "../etc/passwd" }), "lineage.value.unsafe");
  });

  it("never puts lineage strings into issue messages", async () => {
    const manifest = await withPatch();
    const tampered = structuredClone(manifest);
    tampered.derivatives.push({
      id: "label-bad",
      kind: "custom",
      role: "label-reference",
      status: "created",
      source: "original",
      metadata: { lineage: { schemaVersion: "large-image-ingest.lineage.v1", type: "label-reference", input: "original", labelSet: { name: "secret-customer-set", version: "" } } } as never
    });

    const result = validateManifestLineage(tampered);
    expect(result.ok).toBe(false);
    expect(JSON.stringify(result)).not.toContain("secret-customer-set");
  });
});

describe("lineage schema", () => {
  it("rejects a lineage type that does not match the derivative kind", async () => {
    const manifest = await createInspectionManifest();
    const tampered = structuredClone(manifest);
    tampered.derivatives.push({
      id: "wrong-kind",
      kind: "preview",
      status: "created",
      source: "original",
      metadata: { lineage: { schemaVersion: "large-image-ingest.lineage.v1", type: "patch", region: { x: 0, y: 0, width: 1, height: 1 } } } as never
    });

    expect(validateManifestLineage(tampered).issues).toEqual([expect.objectContaining({ code: "lineage.schema.unsupported", path: "derivatives.0.metadata.lineage" })]);
  });
});
