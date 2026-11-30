# Quickstart Validation: Inspection AI Lineage

All scenarios run without models, GPUs, credentials or network services.

## Prerequisites

```bash
npm ci
npm run typecheck
npm test -- lineage
npm run build
```

## Scenario 1: Verified-only export (US1, SC-001, SC-002)

1. Build four manifests with synthetic `File` fixtures: A verified (`ok: true`), B with no verification, C with `ok: false`, D a second manifest with A's checksum and `ok: true`.
2. Run `createDatasetListing([A, B, C, D])` and collect records and the summary.
3. Expect: one record (A, `verified`); summary `excluded.unverified = 1`, `excluded["verification-failed"] = 1`, `duplicates = [{ manifestId: D.id, duplicateOf: A.id }]`.
4. Repeat with `includeUnverified: true`: B appears as `unverified`; C stays excluded.
5. Validate every serialized line with Ajv against `schemas/dataset-listing.v1.schema.json`.

Optional cross-language check (not part of default CI):

```bash
python3 -c 'import json,sys,jsonschema; s=json.load(open("schemas/dataset-listing.v1.schema.json")); [jsonschema.validate(json.loads(l), s) for l in open(sys.argv[1])]' listing.jsonl
```

## Scenario 2: Patch regions (US2)

1. Manifest with `image.width = 4096`, `image.height = 4096`.
2. `createPatchDerivative` with region `{ x: 1024, y: 2048, width: 512, height: 512 }` → attaches; original identity unchanged.
3. Region `{ x: 3900, y: 0, width: 512, height: 512 }` → throws `lineage.region.out_of_bounds`.
4. Manifest with `image.width = null` → attaches; `validateManifestLineage` reports `lineage.region.unchecked` as a warning.
5. Region with `level: 3` and no tile pyramid → throws `lineage.level.unknown`.

## Scenario 3: Model outputs and labels (US3, US4)

1. Attach a patch, then a model output with `input: { derivativeId: patch.id }`, `model: { name: "defect-net", version: "3.2.0" }` and a two-class summary.
2. Attach a second output for the same patch with version `3.3.0`; both stay.
3. Attach a label reference for the same patch with `labelSet: { name: "fab-a-defects", version: "7" }`.
4. Export: the record's derivatives contain the patch region, both outputs and the label reference; from an output, `input.derivativeId` → patch → `region` gives the location on the original (SC-005).
5. Negative cases: missing model version, 65 summary classes, `maxScore: 1.5`, `input` pointing to a model output → each reports its typed code.

## Scenario 4: Memory bound (SC-003)

`npm run test:lineage-memory` (`scripts/check-lineage-memory.mts`) streams 50,000 synthetic manifests from a generator and checks that heap growth stays under 64 MB. Measured: 11.1 MB.

## Scenario 5: Backward compatibility (FR-016)

Attach lineage records, then run the released 1.10.1 `validateManifestDerivatives` and `attachDerivative` behavior (same code paths in `core`): no issues, and `metadata.lineage` survives re-attachment.
