import { validateManifestDerivatives } from "./derivatives.js";
import { assignOptional } from "./derivatives-clone.js";
import {
  DATASET_LISTING_SCHEMA_VERSION,
  type DatasetListingContent,
  type DatasetListingDerivative,
  type DatasetListingExclusionReason,
  type DatasetListingItem,
  type DatasetListingOptions,
  type DatasetListingRecord,
  type DatasetListingStorage,
  type DatasetListingSummary,
  type DerivativeLineage,
  type LineageInput
} from "./lineage-types.js";
import { readLineage, validateManifestLineage } from "./lineage-validation.js";
import type { DerivativeManifest, FileChecksum, IngestManifest } from "./types.js";

const SHA256_HEX = /^[0-9a-f]{64}$/;

/**
 * Streams one record per listable original. Only one content key per listed original is kept in
 * memory, for duplicate detection. The generator's return value is the export summary.
 * @experimental
 */
export async function* createDatasetListing(
  items: Iterable<DatasetListingItem> | AsyncIterable<DatasetListingItem>,
  options: DatasetListingOptions = {}
): AsyncGenerator<DatasetListingRecord, DatasetListingSummary, void> {
  const listed = new Map<string, string>();
  const summary: DatasetListingSummary = {
    included: 0,
    excluded: { "checksum-missing": 0, "verification-failed": 0, unverified: 0, "lineage-invalid": 0 },
    duplicates: []
  };

  for await (const item of items) {
    const reason = exclusionReason(item, options);
    if (reason) {
      summary.excluded[reason] += 1;
      continue;
    }

    const content = toContent(item.manifest.original.checksum) as DatasetListingContent;
    const key = `${content.algorithm}:${content.value}`;
    const duplicateOf = listed.get(key);
    if (duplicateOf !== undefined) {
      summary.duplicates.push({ manifestId: item.manifest.id, duplicateOf });
      continue;
    }

    listed.set(key, item.manifest.id);
    summary.included += 1;
    yield toRecord(item.manifest, content, item.verification ? "verified" : "unverified");
  }

  return summary;
}

/**
 * One JSON Lines line for a record.
 * @experimental
 */
export function serializeDatasetListingRecord(record: DatasetListingRecord): string {
  return `${JSON.stringify(record)}\n`;
}

function exclusionReason(item: DatasetListingItem, options: DatasetListingOptions): DatasetListingExclusionReason | undefined {
  if (!toContent(item.manifest.original.checksum)) {
    return "checksum-missing";
  }
  if (item.verification && !item.verification.ok) {
    return "verification-failed";
  }
  if (!item.verification && options.includeUnverified !== true) {
    return "unverified";
  }
  if (!validateManifestDerivatives(item.manifest).ok || !validateManifestLineage(item.manifest).ok) {
    return "lineage-invalid";
  }
  return undefined;
}

function toRecord(manifest: IngestManifest, content: DatasetListingContent, verification: "verified" | "unverified"): DatasetListingRecord {
  const record: DatasetListingRecord = {
    schemaVersion: DATASET_LISTING_SCHEMA_VERSION,
    manifestId: manifest.id,
    content,
    sizeBytes: manifest.original.sizeBytes,
    mediaType: manifest.original.mediaType,
    width: manifest.image.width,
    height: manifest.image.height,
    verification,
    derivatives: manifest.derivatives.map(toListingDerivative)
  };
  if (manifest.storage) {
    record.storage = toStorage(manifest.storage);
  }
  return record;
}

function toListingDerivative(derivative: DerivativeManifest): DatasetListingDerivative {
  const listed: DatasetListingDerivative = { id: derivative.id, kind: derivative.kind, status: derivative.status };
  const lineage = readLineage(derivative);

  // Numeric fields outside the schema's ranges are left out rather than failing the whole record.
  assignOptional(listed, "role", derivative.role);
  assignOptional(listed, "mediaType", derivative.mediaType);
  assignOptional(listed, "width", isPositiveInteger(derivative.width) ? derivative.width : undefined);
  assignOptional(listed, "height", isPositiveInteger(derivative.height) ? derivative.height : undefined);
  assignOptional(listed, "sizeBytes", Number.isSafeInteger(derivative.sizeBytes) && derivative.sizeBytes! >= 0 ? derivative.sizeBytes : undefined);
  assignOptional(listed, "content", toContent(derivative.checksum));
  assignOptional(listed, "storage", derivative.storage ? toStorage(derivative.storage) : undefined);
  assignOptional(listed, "lineage", lineage === undefined ? undefined : projectLineage(lineage as DerivativeLineage));
  return listed;
}

// Copies only schema fields, so extra application keys inside `metadata.lineage` never reach the listing.
function projectLineage(lineage: DerivativeLineage): DerivativeLineage {
  const { schemaVersion } = lineage;
  switch (lineage.type) {
    case "patch": {
      const { x, y, width, height, level } = lineage.region;
      return { schemaVersion, type: "patch", region: level === undefined ? { x, y, width, height } : { x, y, width, height, level } };
    }
    case "model-output": {
      const projected: DerivativeLineage = {
        schemaVersion,
        type: "model-output",
        input: projectInput(lineage.input),
        model: { name: lineage.model.name, version: lineage.model.version }
      };
      if (lineage.summary) {
        projected.summary = {
          classes: lineage.summary.classes.map(({ label, count, maxScore }) => (maxScore === undefined ? { label, count } : { label, count, maxScore }))
        };
      }
      return projected;
    }
    case "label-reference": {
      const projected: DerivativeLineage = {
        schemaVersion,
        type: "label-reference",
        input: projectInput(lineage.input),
        labelSet: { name: lineage.labelSet.name, version: lineage.labelSet.version }
      };
      assignOptional(projected, "labelerRef", lineage.labelerRef);
      return projected;
    }
  }
}

function projectInput(input: LineageInput): LineageInput {
  return input === "original" ? input : { derivativeId: input.derivativeId };
}

function toContent(checksum: FileChecksum | undefined): DatasetListingContent | undefined {
  return checksum?.algorithm === "sha256" && SHA256_HEX.test(checksum.value) ? { algorithm: "sha256", value: checksum.value } : undefined;
}

function toStorage(storage: { kind: string; label?: string; locationHint?: string }): DatasetListingStorage {
  const listed: DatasetListingStorage = { kind: storage.kind };
  assignOptional(listed, "label", storage.label);
  assignOptional(listed, "locationHint", storage.locationHint);
  return listed;
}

function isPositiveInteger(value: number | undefined): value is number {
  return Number.isSafeInteger(value) && (value as number) > 0;
}
