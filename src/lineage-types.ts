import type {
  DerivativeFailure,
  DerivativeKind,
  DerivativeProvenance,
  DerivativeStatus,
  DerivativeStorageReference,
  FileChecksum,
  IngestManifest,
  VerificationResult
} from "./types.js";

/** @experimental */
export const LINEAGE_SCHEMA_VERSION = "large-image-ingest.lineage.v1" as const;
/** @experimental */
export const DATASET_LISTING_SCHEMA_VERSION = "large-image-ingest.dataset-listing.v1" as const;
/** @experimental */
export const MODEL_OUTPUT_SUMMARY_MAX_CLASSES = 64;

export type LineageSchemaVersion = typeof LINEAGE_SCHEMA_VERSION;
export type DatasetListingSchemaVersion = typeof DATASET_LISTING_SCHEMA_VERSION;

/** The image a model output or label describes: the original, or an image derivative in the same manifest. */
export type LineageInput = "original" | { derivativeId: string };

/** A rectangle in the original's full-resolution pixels, or in the named pyramid level. */
export interface PatchRegion {
  x: number;
  y: number;
  width: number;
  height: number;
  level?: number;
}

export interface PatchLineage {
  schemaVersion: LineageSchemaVersion;
  type: "patch";
  region: PatchRegion;
}

export interface ModelOutputClassSummary {
  label: string;
  count: number;
  maxScore?: number;
}

export interface ModelOutputSummary {
  classes: ModelOutputClassSummary[];
}

export interface ModelOutputLineage {
  schemaVersion: LineageSchemaVersion;
  type: "model-output";
  input: LineageInput;
  model: { name: string; version: string };
  summary?: ModelOutputSummary;
}

export interface LabelReferenceLineage {
  schemaVersion: LineageSchemaVersion;
  type: "label-reference";
  input: LineageInput;
  labelSet: { name: string; version: string };
  labelerRef?: string;
}

export type DerivativeLineage = PatchLineage | ModelOutputLineage | LabelReferenceLineage;

export type LineageValidationIssueCode =
  | "lineage.schema.unsupported"
  | "lineage.region.invalid"
  | "lineage.region.out_of_bounds"
  | "lineage.region.unchecked"
  | "lineage.level.unknown"
  | "lineage.input.missing"
  | "lineage.input.unsupported"
  | "lineage.model.missing"
  | "lineage.label_set.missing"
  | "lineage.labeler.invalid"
  | "lineage.summary.invalid"
  | "lineage.value.unsafe";

export interface LineageValidationIssue {
  code: LineageValidationIssueCode;
  message: string;
  path: string;
  severity: "error" | "warning";
  derivativeId: string;
}

export interface LineageValidationResult {
  ok: boolean;
  issues: LineageValidationIssue[];
}

interface LineageDerivativeInputBase {
  manifest: IngestManifest;
  id?: string;
  status: DerivativeStatus;
  mediaType?: string;
  storage?: DerivativeStorageReference;
}

export interface CreatePatchDerivativeInput extends LineageDerivativeInputBase {
  region: PatchRegion;
  width?: number;
  height?: number;
  sizeBytes?: number;
  checksum?: FileChecksum;
  provenance?: DerivativeProvenance;
}

export interface CreateModelOutputDerivativeInput extends LineageDerivativeInputBase {
  input: LineageInput;
  model: { name: string; version: string };
  summary?: ModelOutputSummary;
  failure?: DerivativeFailure;
}

export interface CreateLabelReferenceDerivativeInput extends LineageDerivativeInputBase {
  input: LineageInput;
  labelSet: { name: string; version: string };
  labelerRef?: string;
}

export interface DatasetListingItem {
  manifest: IngestManifest;
  /** Result of stored-file verification for this manifest; pairing it correctly is the caller's job. */
  verification?: VerificationResult;
}

export interface DatasetListingOptions {
  /** Include originals that were never verified, marked `unverified`. Failed verification is always excluded. */
  includeUnverified?: boolean;
}

export interface DatasetListingContent {
  algorithm: "sha256";
  value: string;
}

export interface DatasetListingStorage {
  kind: string;
  label?: string;
  locationHint?: string;
}

export interface DatasetListingDerivative {
  id: string;
  kind: DerivativeKind;
  status: DerivativeStatus;
  role?: string;
  mediaType?: string;
  width?: number;
  height?: number;
  sizeBytes?: number;
  content?: DatasetListingContent;
  storage?: DatasetListingStorage;
  lineage?: DerivativeLineage;
}

export interface DatasetListingRecord {
  schemaVersion: DatasetListingSchemaVersion;
  manifestId: string;
  content: DatasetListingContent;
  sizeBytes: number;
  mediaType: string;
  width: number | null;
  height: number | null;
  storage?: DatasetListingStorage;
  verification: "verified" | "unverified";
  derivatives: DatasetListingDerivative[];
}

export type DatasetListingExclusionReason =
  | "checksum-missing"
  | "verification-failed"
  | "unverified"
  | "lineage-invalid";

export interface DatasetListingSummary {
  included: number;
  excluded: Record<DatasetListingExclusionReason, number>;
  duplicates: { manifestId: string; duplicateOf: string }[];
}
