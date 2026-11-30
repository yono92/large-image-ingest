# Data Model: Inspection AI Lineage

All lineage records are ordinary `DerivativeManifest` entries (see [research R1](research.md#r1-where-lineage-lives-in-the-manifest)). New data lives only in `derivative.metadata.lineage`.

## Lineage (in `derivative.metadata.lineage`)

Common fields:

| Field | Type | Rule |
| --- | --- | --- |
| `schemaVersion` | `"large-image-ingest.lineage.v1"` | Required |
| `type` | `"patch" \| "model-output" \| "label-reference"` | Required; must match the derivative kind and role below |

### Patch (`kind: "tile"`, no role requirement)

| Field | Type | Rule |
| --- | --- | --- |
| `region.x`, `region.y` | integer | ≥ 0 |
| `region.width`, `region.height` | integer | > 0 |
| `region.level` | integer | Optional; ≥ 0; must exist in a created tile pyramid of the same manifest |

Bounds: `x + width ≤ W` and `y + height ≤ H`, where `W, H` are the original's or the level's dimensions ([R3](research.md#r3-patch-region-bounds)).

### Model output (`kind: "custom"`, `role: "model-output"`)

| Field | Type | Rule |
| --- | --- | --- |
| `input` | `"original"` or `{ derivativeId }` | The derivative must exist in the same manifest and be `preview`, `thumbnail` or `tile`. The object form keeps an id named `original` unambiguous |
| `model.name`, `model.version` | string | Required; 1–128 characters; no unsafe values |
| `summary.classes[]` | array | Optional; at most 64 entries |
| `summary.classes[].label` | string | 1–128 characters; unique within the summary |
| `summary.classes[].count` | integer | ≥ 0 |
| `summary.classes[].maxScore` | number | Optional; 0 to 1 |

The prediction file is `derivative.storage`. Individual predictions are never stored.

### Label reference (`kind: "custom"`, `role: "label-reference"`)

| Field | Type | Rule |
| --- | --- | --- |
| `input` | as model output | as model output |
| `labelSet.name`, `labelSet.version` | string | Required; 1–128 characters; no unsafe values |
| `labelerRef` | string | Optional; 1–128 characters; opaque application id, left out of default logs |

The label file is `derivative.storage`.

"Unsafe values" reuse the derivative storage rules: no credential, signature or token patterns, no `../`, no drive-letter paths.

## Lineage validation issue

`{ code, message, path, severity: "error" | "warning", derivativeId }`

| Code | Severity | When |
| --- | --- | --- |
| `lineage.schema.unsupported` | error | Unknown `schemaVersion` or `type`, or type does not match kind/role |
| `lineage.region.invalid` | error | Non-integer, negative origin, or non-positive size |
| `lineage.region.out_of_bounds` | error | Region exceeds known bounds |
| `lineage.region.unchecked` | warning | Original dimensions unknown |
| `lineage.level.unknown` | error | `level` not found in a created tile pyramid |
| `lineage.input.missing` | error | `input` derivative not in the manifest |
| `lineage.input.unsupported` | error | `input` derivative is not preview, thumbnail or tile |
| `lineage.model.missing` | error | Model name or version missing or out of length |
| `lineage.label_set.missing` | error | Label set name or version missing or out of length |
| `lineage.labeler.invalid` | error | `labelerRef` empty or over 128 characters |
| `lineage.summary.invalid` | error | Over 64 classes, duplicate label, negative or non-integer count, score outside 0–1 |
| `lineage.value.unsafe` | error | A string field matches an unsafe pattern |

## Dataset listing record (one JSON line)

Schema: [dataset-listing.v1.schema.json](../../schemas/dataset-listing.v1.schema.json).

| Field | Source |
| --- | --- |
| `schemaVersion` | `"large-image-ingest.dataset-listing.v1"` |
| `manifestId` | `manifest.id` |
| `content` | `{ algorithm, value }` from `manifest.original.checksum` |
| `sizeBytes`, `mediaType` | `manifest.original` |
| `width`, `height` | `manifest.image` (may be `null`) |
| `storage` | `manifest.storage` when present |
| `verification` | `"verified"` or `"unverified"` |
| `derivatives[]` | `id`, `kind`, `status`, and when present `role`, `mediaType`, `width`, `height`, `sizeBytes`, `content`, `storage`, `lineage` |

Not included: original filename, fingerprint, upload and resume state, provenance, failure details, any `metadata` other than `lineage`.

## Export summary (generator return value)

| Field | Meaning |
| --- | --- |
| `included` | Records written |
| `excluded` | Counts by reason: `unverified`, `verification-failed`, `checksum-missing`, `lineage-invalid` |
| `duplicates[]` | `{ manifestId, duplicateOf }` for each later occurrence of listed content |

## Export decision per original

```text
no whole-file SHA-256                        → excluded: checksum-missing
verification.ok === false                    → excluded: verification-failed
no verification and not includeUnverified    → excluded: unverified
lineage or derivative validation has errors  → excluded: lineage-invalid
content already listed                       → duplicate
otherwise                                    → record (verified | unverified)
```
