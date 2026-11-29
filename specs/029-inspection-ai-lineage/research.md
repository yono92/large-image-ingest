# Research: Inspection AI Lineage

## R1. Where lineage lives in the manifest

- **Decision**: Store lineage under `derivative.metadata.lineage`. Patches use the existing `tile` kind; model outputs and label references use `custom` with `role` set to `model-output` or `label-reference`. `metadata.lineage.type` is the discriminator.
- **Rationale**: `attachDerivative` in every released version copies `metadata` with `structuredClone` but drops unknown top-level fields, and released validators reject unknown kinds with `derivative.kind.unsupported`. Keeping kinds and top-level fields unchanged means manifests written by 1.11 stay valid and lossless when an older SDK re-attaches or validates them (FR-016). No Stable `core` type or validator changes.
- **Alternatives considered**: New `DerivativeKind` values (`patch`, `model-output`, `label`) — clearer, but older validators would reject them and widening a Stable union breaks exhaustive switches. A new top-level `lineage` field — older `attachDerivative` would silently drop it.

## R2. Which inputs a model output or label may reference

- **Decision**: `input` is `"original"` or the id of a `preview`, `thumbnail` or `tile` derivative in the same manifest.
- **Rationale**: Model outputs and labels describe images. Restricting inputs to image-like derivatives rules out chains and cycles (output of an output) without graph walks.
- **Alternatives considered**: Any derivative with cycle detection — more code for a case no story needs.

## R3. Patch region bounds

- **Decision**: Without `level`, check the region against `manifest.image.width/height`; when either is `null`, store the region and report a `lineage.region.unchecked` warning. With `level`, look for a `created` `tile` derivative whose `tilePyramid` has that level and check against that level's size; if none exists, report `lineage.level.unknown`.
- **Rationale**: Uses only dimensions the manifest already records (TIFF probe or Node metadata helpers). Never guesses (FR-009).

## R4. Verification state at export

- **Decision**: Export input items are `{ manifest, verification? }`, where `verification` is the `VerificationResult` from `verifyNodeFileManifest` or `verifyIngestIntegrity`. Missing → `unverified`; `ok: false` → `verification-failed`; `ok: true` → `verified`. `includeUnverified` admits only `unverified`; failed verification is always excluded.
- **Rationale**: Reuses the existing verification (spec assumption) and needs no new persisted state. A known-corrupt original must never reach training.
- **Limitation**: `VerificationResult` carries no manifest identity, so pairing is the caller's responsibility. Documented in the guide. Binding results to manifests would require a new verification record format, which is out of scope.
- **Alternatives considered**: Requiring the workflow evidence bundle — strong binding, but forces every user onto the Experimental `workflow` path.

## R5. Duplicate content and memory

- **Decision**: Key content by `checksum.algorithm + ":" + checksum.value`. The first occurrence in input order is listed; later ones are reported in the summary as `{ manifestId, duplicateOf }`. Originals without a whole-file checksum are excluded as `checksum-missing`.
- **Rationale**: FR-004 requires content identity. Detecting duplicates in a stream requires remembering one key per listed original, so memory grows with the number of distinct originals (about 100 bytes each, roughly 5 MB for 50,000) but never with manifest or derivative contents.
- **Spec impact**: SC-003 as first written ("does not grow with the count") cannot hold together with FR-004. SC-003 is amended to bound memory per distinct original.

## R6. Output format and schema publication

- **Decision**: JSON Lines, one `DatasetListingRecord` per line, no summary line; the summary is the generator's return value. The JSON Schema (draft 2020-12) ships in the npm package at `schemas/dataset-listing.v1.schema.json` and is exported as `large-image-ingest/schemas/dataset-listing.v1.schema.json`.
- **Rationale**: Every line has one shape, so Python reads it with `json.loads` per line and validates with `jsonschema`. Shipping the schema with the package versions it with the code that writes it (FR-006).
- **Alternatives considered**: A trailing summary line — mixed record shapes complicate consumers. Parquet — needs a runtime dependency.

## R7. Schema conformance test

- **Decision**: Add `ajv` as a development dependency; the listing test validates generated records against the shipped schema with Ajv.
- **Rationale**: SC-002 requires a generic validator, not SDK code. Runtime dependencies stay at zero.

## R8. Packaging and stability

- **Decision**: New Experimental subpath `large-image-ingest/lineage`, browser-safe (no Node imports), released as 1.11.0.
- **Rationale**: Matches the spec assumption and the existing tier rules. Browser-safe because lineage recording often happens next to the upload UI, and export only needs async iteration.
