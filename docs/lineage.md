# Inspection AI Lineage

`large-image-ingest/lineage` (Experimental) connects ingested originals to the patches, model outputs and ground-truth labels an inspection AI pipeline produces, and exports a verified dataset listing that training code in any language can read. It records references only: it never decodes pixels, cuts patches, runs models or reads prediction and label files.

## Record lineage

Each builder returns an ordinary derivative to pass to `attachDerivative` from `large-image-ingest/core`. Lineage is stored in `derivative.metadata.lineage`, so manifests stay valid and lossless in releases that predate this module.

```ts
import { attachDerivative } from "large-image-ingest/core";
import {
  createLabelReferenceDerivative,
  createModelOutputDerivative,
  createPatchDerivative
} from "large-image-ingest/lineage";

let next = attachDerivative(manifest, createPatchDerivative({
  manifest,
  id: "patch-0042",
  status: "created",
  region: { x: 1024, y: 2048, width: 512, height: 512 }, // original pixels; add `level` for a pyramid level
  storage: { kind: "object", label: "patches", locationHint: "patches/0042.png" }
}));

next = attachDerivative(next, createModelOutputDerivative({
  manifest: next,
  id: "defects-3.2.0",
  status: "created",
  input: { derivativeId: "patch-0042" },
  model: { name: "defect-net", version: "3.2.0" },
  summary: { classes: [{ label: "scratch", count: 2, maxScore: 0.91 }] },
  storage: { kind: "object", locationHint: "predictions/0042.json" }
}));

next = attachDerivative(next, createLabelReferenceDerivative({
  manifest: next,
  id: "labels-v7",
  status: "created",
  input: { derivativeId: "patch-0042" },
  labelSet: { name: "fab-a-defects", version: "7" },
  storage: { kind: "object", locationHint: "labels/0042.json" }
}));
```

| Record | Kind / role | Required | Notes |
| --- | --- | --- | --- |
| Patch | `tile` | `region` | Checked against `manifest.image` or the named level of a created tile pyramid. Unknown dimensions store the region with a `lineage.region.unchecked` warning |
| Model output | `custom` / `model-output` | `input`, `model.name`, `model.version` | Optional summary: at most 64 classes, each with a count and a 0–1 `maxScore`. Individual predictions stay in the stored file |
| Label reference | `custom` / `label-reference` | `input`, `labelSet.name`, `labelSet.version` | Optional `labelerRef` is an opaque application id; do not put names or emails in it |

`input` is `"original"` or `{ derivativeId }` of a preview, thumbnail or tile in the same manifest. Builders throw `LineageError` with a typed `lineage.*` code and never return an invalid record. `validateManifestLineage(manifest)` reports the same codes for manifests built elsewhere. Issue messages never contain model names, label set names, labeler references or storage hints.

## Export a dataset listing

```ts
import { createWriteStream } from "node:fs";
import { createDatasetListing, serializeDatasetListingRecord } from "large-image-ingest/lineage";

const out = createWriteStream("dataset.jsonl");
const listing = createDatasetListing(items); // Iterable or AsyncIterable of { manifest, verification? }
for (;;) {
  const next = await listing.next();
  if (next.done) {
    console.log(next.value); // { included, excluded: { ... }, duplicates: [...] }
    break;
  }
  out.write(serializeDatasetListingRecord(next.value));
}
out.end();
```

Each item pairs a manifest with the `VerificationResult` of its stored copy (from `verifyNodeFileManifest` or `verifyIngestIntegrity`). The result carries no manifest identity, so pairing them correctly is the application's job.

| Original | Outcome |
| --- | --- |
| No whole-file SHA-256 | Excluded: `checksum-missing` |
| Verification `ok: false` | Excluded: `verification-failed`, always |
| Never verified | Excluded: `unverified`, unless `includeUnverified: true`, which lists it marked `unverified` |
| Invalid derivatives or lineage | Excluded: `lineage-invalid` |
| Same content as an earlier listed original | Reported in `duplicates` |
| Otherwise | Listed as `verified` |

The listing streams: it keeps one content key per listed original for duplicate detection and nothing else (50,000 originals measured at about 11 MB of heap growth; `npm run test:lineage-memory`).

Records contain content identity, size, media type, dimensions, storage reference, verification state and derivatives with their lineage. They never contain the original filename, fingerprint, upload or resume state, provenance, failure details, or application keys added inside `metadata.lineage`.

## Read it from Python

Every line follows `schemas/dataset-listing.v1.schema.json`, shipped in the package (`large-image-ingest/schemas/dataset-listing.v1.schema.json`):

```python
import json
import jsonschema

schema = json.load(open("node_modules/large-image-ingest/schemas/dataset-listing.v1.schema.json"))
for line in open("dataset.jsonl"):
    record = json.loads(line)
    jsonschema.validate(record, schema)
    patches = [d for d in record["derivatives"] if d.get("lineage", {}).get("type") == "patch"]
```
