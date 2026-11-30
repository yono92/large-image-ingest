# Implementation Plan: Inspection AI Lineage

**Branch**: `029-inspection-ai-lineage` | **Date**: 2026-11-30 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/029-inspection-ai-lineage/spec.md`

## Summary

Add an Experimental, browser-safe `large-image-ingest/lineage` subpath that records patch source regions, model outputs and ground-truth label references as ordinary derivatives (lineage stored in `derivative.metadata.lineage`), validates them, and streams a verified-only JSON Lines dataset listing described by a JSON Schema shipped in the package. No Stable `core` contract changes. Released as 1.11.0.

## Technical Context

**Language/Version**: TypeScript (strict), ESM-first with CommonJS output, Node.js 20+ and modern browsers

**Primary Dependencies**: None at runtime. Development only: `ajv` for schema conformance tests (research R7)

**Storage**: N/A. Lineage lives inside existing manifests; the listing is written by the caller

**Testing**: Vitest unit tests; Ajv schema conformance; a heap-growth script for 50,000 synthetic manifests

**Target Platform**: Browser and Node.js (no Node imports in the subpath)

**Project Type**: Library (single package, subpath exports)

**Performance Goals**: Export throughput limited by the caller's manifest source; no full-collection buffering

**Constraints**: Heap growth under 64 MB for 50,000 originals (SC-003); each new module under 500 lines; zero runtime dependencies

**Scale/Scope**: 3 record builders, 1 validator, 1 listing generator, 1 serializer, 1 JSON Schema

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How |
| --- | --- | --- |
| I. Preserve originals, separate derivatives | Pass | Patches, outputs and labels are derivatives; builders and export never touch `original`. SC-004 tests it |
| II. Observable, recoverable state | Pass (N/A) | No upload state is added. Export reports every exclusion by reason |
| III. Adapter-based, framework-agnostic | Pass | No pixel decoding, model execution or provider code; browser-safe subpath; storage stays a caller reference |
| IV. Stable TypeScript contracts, versioned artifacts | Pass | Versioned `lineage.v1` and `dataset-listing.v1`; shipped JSON Schema; Experimental tier; README, guide and tests updated together |
| V. Validate, verify, handle data conservatively | Pass | Typed `lineage.*` codes; unsafe-value checks on every string; labeler and model names never in messages; verified-only default; credential-free tests |

Post-design re-check: still passes. The one spec change (SC-003) is recorded in research R5 and the spec's clarifications.

## Project Structure

### Documentation (this feature)

```text
specs/029-inspection-ai-lineage/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── lineage-api.md                   # schema moved to /schemas during implementation
└── tasks.md                             # next: speckit-tasks
```

### Source Code (repository root)

```text
src/
├── lineage.ts             # subpath entry: constants and re-exports, @experimental
├── lineage-types.ts       # lineage, issue, listing record and summary types
├── lineage-records.ts     # createPatch/ModelOutput/LabelReferenceDerivative
├── lineage-validation.ts  # validateManifestLineage
├── lineage-listing.ts     # createDatasetListing, serializeDatasetListingRecord
└── derivatives.ts         # export the existing unsafe-value check for reuse (internal only)

schemas/
└── dataset-listing.v1.schema.json

tests/
├── lineage-records.test.ts      # builders and validation (quickstart 2, 3)
└── lineage-listing.test.ts      # export, Ajv conformance and compatibility (quickstart 1, 5)

scripts/
└── check-lineage-memory.mts     # opt-in via npm run test:lineage-memory (quickstart 4)

docs/lineage.md                  # feature guide page
```

Packaging touch points, following the `provenance` subpath: `package.json` (`exports["./lineage"]`, `exports["./schemas/dataset-listing.v1.schema.json"]`, `files` + `schemas`, `test:lineage-memory` script, `ajv` devDependency), `typedoc.json` entry point, `tsconfig.examples.json` path, `tests/package-exports.test.ts`, `scripts/verify-package-consumption.cts`, README Stability table and AI section, `docs/guide.md` link, `docs/roadmap.md`, `CHANGELOG.md`.

**Structure Decision**: Single package with one new Experimental subpath, mirroring `provenance` and `workflow`.

## Complexity Tracking

No constitution violations.
