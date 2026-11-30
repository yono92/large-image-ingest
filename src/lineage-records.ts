import { assertSafeDerivativeReference, createDerivativeReference } from "./derivatives.js";
import {
  LINEAGE_SCHEMA_VERSION,
  type CreateLabelReferenceDerivativeInput,
  type CreateModelOutputDerivativeInput,
  type CreatePatchDerivativeInput,
  type DerivativeLineage,
  type LineageInput
} from "./lineage-types.js";
import { LineageError, validateDerivativeLineage } from "./lineage-validation.js";
import type { DerivativeManifest, DerivativeMetadata } from "./types.js";
import type { CreateDerivativeReferenceInput } from "./types-transport.js";

/**
 * Records a patch or tile cut from the original. Pass the result to `attachDerivative`.
 * @experimental
 */
export function createPatchDerivative(input: CreatePatchDerivativeInput): DerivativeManifest {
  const { region, ...rest } = input;
  return createLineageDerivative({ ...rest, kind: "tile" }, {
    schemaVersion: LINEAGE_SCHEMA_VERSION,
    type: "patch",
    region: { ...region }
  });
}

/**
 * Records a model's output for the original or one of its image derivatives.
 * @experimental
 */
export function createModelOutputDerivative(input: CreateModelOutputDerivativeInput): DerivativeManifest {
  const { input: source, model, summary, ...rest } = input;
  const lineage: DerivativeLineage = {
    schemaVersion: LINEAGE_SCHEMA_VERSION,
    type: "model-output",
    input: cloneInput(source),
    model: { name: model.name, version: model.version }
  };
  if (summary !== undefined) {
    lineage.summary = { classes: summary.classes.map((entry) => ({ ...entry })) };
  }
  return createLineageDerivative({ ...rest, kind: "custom", role: "model-output" }, lineage);
}

/**
 * Records a reference to ground-truth labels for the original or one of its image derivatives.
 * @experimental
 */
export function createLabelReferenceDerivative(input: CreateLabelReferenceDerivativeInput): DerivativeManifest {
  const { input: source, labelSet, labelerRef, ...rest } = input;
  const lineage: DerivativeLineage = {
    schemaVersion: LINEAGE_SCHEMA_VERSION,
    type: "label-reference",
    input: cloneInput(source),
    labelSet: { name: labelSet.name, version: labelSet.version }
  };
  if (labelerRef !== undefined) {
    lineage.labelerRef = labelerRef;
  }
  return createLineageDerivative({ ...rest, kind: "custom", role: "label-reference" }, lineage);
}

function createLineageDerivative(input: CreateDerivativeReferenceInput, lineage: DerivativeLineage): DerivativeManifest {
  // Lineage lives in `metadata`, which every released `attachDerivative` deep-copies (research R1).
  const derivative = createDerivativeReference({ ...input, metadata: { lineage } as DerivativeMetadata });
  const blocking = validateDerivativeLineage(derivative, input.manifest).find((issue) => issue.severity === "error");
  if (blocking) {
    throw new LineageError(blocking.code);
  }
  assertSafeDerivativeReference(derivative, input.manifest);
  return derivative;
}

function cloneInput(input: LineageInput): LineageInput {
  return input === "original" ? input : { derivativeId: input.derivativeId };
}
