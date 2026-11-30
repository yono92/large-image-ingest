# Contract: `large-image-ingest/lineage` (Experimental)

Browser-safe; no Node imports. Every export carries an `@experimental` TSDoc tag. Field rules are in [data-model.md](../data-model.md).

## Constants

```ts
export const LINEAGE_SCHEMA_VERSION = "large-image-ingest.lineage.v1";
export const DATASET_LISTING_SCHEMA_VERSION = "large-image-ingest.dataset-listing.v1";
export const MODEL_OUTPUT_SUMMARY_MAX_CLASSES = 64;
```

## Record builders

Each returns a `DerivativeManifest` to pass to the existing `attachDerivative` from `large-image-ingest/core`. Builders throw `LineageError` (own class, like other Experimental subpaths, so the Stable `IngestErrorCode` union is unchanged) with the first blocking `lineage.*` code, so an invalid record is never attached (spec US2 scenario 2). Unsafe storage references still throw the core `LargeImageIngestError`.

```ts
export type LineageInput = "original" | { derivativeId: string };

export function createPatchDerivative(input: {
  manifest: IngestManifest;
  id?: string;
  status: DerivativeStatus;
  region: { x: number; y: number; width: number; height: number; level?: number };
  mediaType?: string;
  width?: number;
  height?: number;
  sizeBytes?: number;
  checksum?: FileChecksum;
  storage?: DerivativeStorageReference;
  provenance?: DerivativeProvenance;
}): DerivativeManifest;

export function createModelOutputDerivative(input: {
  manifest: IngestManifest;
  id?: string;
  status: DerivativeStatus;
  input: LineageInput;
  model: { name: string; version: string };
  summary?: { classes: { label: string; count: number; maxScore?: number }[] };
  mediaType?: string;
  storage?: DerivativeStorageReference;
  failure?: DerivativeFailure;
}): DerivativeManifest;

export function createLabelReferenceDerivative(input: {
  manifest: IngestManifest;
  id?: string;
  status: DerivativeStatus;
  input: LineageInput;
  labelSet: { name: string; version: string };
  labelerRef?: string;
  mediaType?: string;
  storage?: DerivativeStorageReference;
}): DerivativeManifest;
```

A `lineage.region.unchecked` warning does not block a builder.

## Validation

```ts
export interface LineageValidationIssue {
  code: LineageValidationIssueCode;
  message: string;
  path: string;
  severity: "error" | "warning";
  derivativeId: string;
}

export function validateManifestLineage(manifest: IngestManifest): {
  ok: boolean;                // no error-severity issues
  issues: LineageValidationIssue[];
};
```

Checks every derivative that has `metadata.lineage`; derivatives without it are ignored. Messages never contain model names, label set names, labeler references or storage hints.

## Dataset listing

```ts
export interface DatasetListingItem {
  manifest: IngestManifest;
  verification?: VerificationResult;
}

export function createDatasetListing(
  items: Iterable<DatasetListingItem> | AsyncIterable<DatasetListingItem>,
  options?: { includeUnverified?: boolean }
): AsyncGenerator<DatasetListingRecord, DatasetListingSummary, void>;

export function serializeDatasetListingRecord(record: DatasetListingRecord): string; // JSON + "\n"
```

- Pulls one item at a time; holds one content key per listed original (research R5).
- Runs `validateManifestDerivatives` and `validateManifestLineage`; any error excludes the original as `lineage-invalid`.
- Records satisfy [`schemas/dataset-listing.v1.schema.json`](../../../schemas/dataset-listing.v1.schema.json) (moved there from this directory during implementation), shipped in the package and exported as `large-image-ingest/schemas/dataset-listing.v1.schema.json`.

## Unchanged

`large-image-ingest/core` exports, `DerivativeKind`, `DerivativeManifest` and `validateManifestDerivatives` behavior do not change.
