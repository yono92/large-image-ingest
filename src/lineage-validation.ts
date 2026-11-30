import { containsUnsafeValue } from "./derivatives.js";
import { isRecord } from "./derivatives-clone.js";
import {
  LINEAGE_SCHEMA_VERSION,
  MODEL_OUTPUT_SUMMARY_MAX_CLASSES,
  type DerivativeLineage,
  type LineageValidationIssue,
  type LineageValidationIssueCode,
  type LineageValidationResult,
  type PatchRegion
} from "./lineage-types.js";
import type { DerivativeManifest, IngestManifest } from "./types.js";

const MAX_TEXT_LENGTH = 128;
const IMAGE_INPUT_KINDS = new Set(["preview", "thumbnail", "tile"]);

// Fixed messages: lineage strings (model names, label sets, labeler references) never reach issue text.
const MESSAGES: Record<LineageValidationIssueCode, string> = {
  "lineage.schema.unsupported": "Lineage schema version or type is unsupported for this derivative.",
  "lineage.region.invalid": "Patch region must use non-negative integer origin and positive integer size.",
  "lineage.region.out_of_bounds": "Patch region extends outside the source image.",
  "lineage.region.unchecked": "Patch region bounds were not checked because source dimensions are unknown.",
  "lineage.level.unknown": "Patch region names a pyramid level with no created tile pyramid.",
  "lineage.input.missing": "Lineage input derivative is missing from the manifest.",
  "lineage.input.unsupported": "Lineage input must be the original or a preview, thumbnail or tile derivative.",
  "lineage.model.missing": "Model name and version are required and limited to 128 characters.",
  "lineage.label_set.missing": "Label set name and version are required and limited to 128 characters.",
  "lineage.labeler.invalid": "Labeler reference is limited to 1-128 characters.",
  "lineage.summary.invalid": "Model output summary is invalid.",
  "lineage.value.unsafe": "Lineage contains an unsafe value."
};

/** @experimental */
export class LineageError extends Error {
  readonly code: LineageValidationIssueCode;

  constructor(code: LineageValidationIssueCode) {
    super(MESSAGES[code]);
    this.name = "LineageError";
    this.code = code;
  }
}

/** @experimental */
export function isLineageError(value: unknown): value is LineageError {
  return value instanceof LineageError;
}

export function readLineage(derivative: DerivativeManifest): unknown {
  return isRecord(derivative.metadata) ? (derivative.metadata as Record<string, unknown>).lineage : undefined;
}

/**
 * Validates every derivative that carries `metadata.lineage`; other derivatives are ignored.
 * @experimental
 */
export function validateManifestLineage(manifest: IngestManifest): LineageValidationResult {
  const issues: LineageValidationIssue[] = [];

  for (const [index, derivative] of manifest.derivatives.entries()) {
    for (const issue of validateDerivativeLineage(derivative, manifest)) {
      issues.push({ ...issue, path: `derivatives.${index}.${issue.path}` });
    }
  }

  return { ok: issues.every((issue) => issue.severity !== "error"), issues };
}

export function validateDerivativeLineage(derivative: DerivativeManifest, manifest: IngestManifest): LineageValidationIssue[] {
  const lineage = readLineage(derivative);
  if (lineage === undefined) {
    return [];
  }

  const issues: LineageValidationIssue[] = [];
  const add = (code: LineageValidationIssueCode, path: string, severity: "error" | "warning" = "error") => {
    issues.push({ code, message: MESSAGES[code], path: `metadata.lineage${path}`, severity, derivativeId: derivative.id });
  };

  if (!isRecord(lineage) || lineage.schemaVersion !== LINEAGE_SCHEMA_VERSION || !typeMatchesDerivative(lineage.type, derivative)) {
    add("lineage.schema.unsupported", "");
    return issues;
  }

  const typed = lineage as unknown as DerivativeLineage;
  if (typed.type === "patch") {
    validateRegion(typed.region, derivative, manifest, add);
  } else {
    validateInput(typed.input, manifest, add);
    if (typed.type === "model-output") {
      validatePair(typed.model, "lineage.model.missing", ".model", add);
      validateSummary(typed.summary, add);
    } else {
      validatePair(typed.labelSet, "lineage.label_set.missing", ".labelSet", add);
      if (typed.labelerRef !== undefined) {
        if (!isBoundedText(typed.labelerRef)) {
          add("lineage.labeler.invalid", ".labelerRef");
        } else if (containsUnsafeValue(typed.labelerRef)) {
          add("lineage.value.unsafe", ".labelerRef");
        }
      }
    }
  }

  return issues;
}

type AddIssue = (code: LineageValidationIssueCode, path: string, severity?: "error" | "warning") => void;

function typeMatchesDerivative(type: unknown, derivative: DerivativeManifest): boolean {
  switch (type) {
    case "patch":
      return derivative.kind === "tile";
    case "model-output":
    case "label-reference":
      return derivative.kind === "custom" && derivative.role === type;
    default:
      return false;
  }
}

function validateRegion(region: unknown, derivative: DerivativeManifest, manifest: IngestManifest, add: AddIssue): void {
  if (!isRegion(region)) {
    add("lineage.region.invalid", ".region");
    return;
  }

  let bounds: { width: number | null; height: number | null } = manifest.image;
  if (region.level !== undefined) {
    const level = findPyramidLevel(manifest, derivative.id, region.level);
    if (!level) {
      add("lineage.level.unknown", ".region.level");
      return;
    }
    bounds = level;
  }

  if (bounds.width === null || bounds.height === null) {
    add("lineage.region.unchecked", ".region", "warning");
    return;
  }

  if (region.x + region.width > bounds.width || region.y + region.height > bounds.height) {
    add("lineage.region.out_of_bounds", ".region");
  }
}

function isRegion(value: unknown): value is PatchRegion {
  if (!isRecord(value)) {
    return false;
  }
  const { x, y, width, height, level } = value;
  return isNonNegativeInteger(x) && isNonNegativeInteger(y) && isPositiveInteger(width) && isPositiveInteger(height)
    && (level === undefined || isNonNegativeInteger(level));
}

function findPyramidLevel(manifest: IngestManifest, selfId: string, level: number): { width: number; height: number } | undefined {
  for (const derivative of manifest.derivatives) {
    if (derivative.id === selfId || derivative.kind !== "tile" || derivative.status !== "created") {
      continue;
    }
    const found = derivative.tilePyramid?.levels.find((candidate) => candidate.level === level);
    if (found) {
      return found;
    }
  }
  return undefined;
}

function validateInput(input: unknown, manifest: IngestManifest, add: AddIssue): void {
  if (input === "original") {
    return;
  }
  const derivativeId = isRecord(input) ? input.derivativeId : undefined;
  const target = typeof derivativeId === "string" ? manifest.derivatives.find((candidate) => candidate.id === derivativeId) : undefined;
  if (!target) {
    add("lineage.input.missing", ".input");
  } else if (!IMAGE_INPUT_KINDS.has(target.kind)) {
    add("lineage.input.unsupported", ".input");
  }
}

function validatePair(value: unknown, code: LineageValidationIssueCode, path: string, add: AddIssue): void {
  if (!isRecord(value) || !isBoundedText(value.name) || !isBoundedText(value.version)) {
    add(code, path);
  } else if (containsUnsafeValue(value.name) || containsUnsafeValue(value.version)) {
    add("lineage.value.unsafe", path);
  }
}

function validateSummary(summary: unknown, add: AddIssue): void {
  if (summary === undefined) {
    return;
  }
  const classes = isRecord(summary) ? summary.classes : undefined;
  if (!Array.isArray(classes) || classes.length > MODEL_OUTPUT_SUMMARY_MAX_CLASSES) {
    add("lineage.summary.invalid", ".summary");
    return;
  }

  const labels = new Set<string>();
  for (const entry of classes) {
    const valid = isRecord(entry) && isBoundedText(entry.label) && !labels.has(entry.label) && isNonNegativeInteger(entry.count)
      && (entry.maxScore === undefined || (typeof entry.maxScore === "number" && entry.maxScore >= 0 && entry.maxScore <= 1));
    if (!valid) {
      add("lineage.summary.invalid", ".summary");
      return;
    }
    labels.add(entry.label as string);
  }

  if (containsUnsafeValue([...labels])) {
    add("lineage.value.unsafe", ".summary");
  }
}

function isBoundedText(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= MAX_TEXT_LENGTH;
}

function isNonNegativeInteger(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) >= 0;
}

function isPositiveInteger(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) > 0;
}
