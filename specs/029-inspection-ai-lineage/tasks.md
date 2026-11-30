# Tasks: Inspection AI Lineage

Format: `- [ ] T### [P] [US#] Description with file path`. `[P]` = can run in parallel with other `[P]` tasks in the same phase.

## Phase 1: Setup

- [x] T001 Add `ajv` as a devDependency and the `test:lineage-memory` script in `package.json`.
- [x] T002 Move `contracts/dataset-listing.v1.schema.json` to `schemas/dataset-listing.v1.schema.json`; leave a pointer in `specs/029-inspection-ai-lineage/contracts/lineage-api.md`.

## Phase 2: Foundational

- [x] T003 Export the existing unsafe-value check from `src/derivatives.ts` for internal reuse, with no behavior change.
- [x] T004 Define lineage, issue, listing record and summary types in `src/lineage-types.ts`.
- [x] T005 Create the `src/lineage.ts` entry with constants and `@experimental` re-exports; wire `exports["./lineage"]`, `exports["./schemas/dataset-listing.v1.schema.json"]` and `files` in `package.json`, `typedoc.json`, `tsconfig.examples.json`, `tests/package-exports.test.ts`, `scripts/verify-package-consumption.cts`.

## Phase 3: US2 Patch regions (P2, prerequisite for US3/US4 inputs)

- [x] T006 [US2] Patch region validation (invalid, out of bounds, unchecked warning, unknown level) in `src/lineage-validation.ts`.
- [x] T007 [US2] `createPatchDerivative` in `src/lineage-records.ts`; throws on blocking issues.
- [x] T008 [P] [US2] Tests in `tests/lineage-records.test.ts` (builders and validation together) for quickstart scenario 2 and original immutability (SC-004).

## Phase 4: US3 Model outputs (P3)

- [x] T009 [US3] Input, model and summary validation in `src/lineage-validation.ts`.
- [x] T010 [US3] `createModelOutputDerivative` in `src/lineage-records.ts`.
- [x] T011 [P] [US3] Tests for two model versions, missing version, 65 classes, out-of-range score, unsupported input.

## Phase 5: US4 Label references (P4)

- [x] T012 [US4] Label set and labeler validation; `createLabelReferenceDerivative`.
- [x] T013 [P] [US4] Tests for two label set versions, missing version, unsafe labeler reference.

## Phase 6: US1 Dataset listing (P1)

- [x] T014 [US1] `createDatasetListing` and `serializeDatasetListingRecord` in `src/lineage-listing.ts` following the data-model decision table.
- [x] T015 [US1] Tests in `tests/lineage-listing.test.ts`: quickstart scenario 1, Ajv conformance of every line, lineage round trip (SC-005), `metadata.lineage` surviving `attachDerivative` and passing `validateManifestDerivatives` (FR-016).
- [x] T016 [P] [US1] Heap-growth check for 50,000 manifests in `scripts/check-lineage-memory.mts` (ESM, run with `--expose-gc`), run by `npm run test:lineage-memory` (SC-003).

US1 is P1 but is built last because its records embed the lineage defined in US2–US4.

## Phase 7: Polish

- [x] T017 [P] Feature guide `docs/lineage.md`; link from `docs/guide.md`; add `lineage` to the README Stability table and AI section.
- [x] T018 [P] `CHANGELOG.md` Unreleased entry and `docs/roadmap.md` checkboxes.
- [x] T019 Run `npm run typecheck`, `npm test`, `npm run build`, `npm run test:lineage-memory`; confirm every new module is under 500 lines.

## Dependencies

T001–T005 → US2 → US3 → US4 → US1 → Polish. Within a phase, `[P]` test tasks can be written alongside implementation.

## MVP

US2 + US1 with patches only is the smallest useful slice: a verified dataset listing whose tiles trace back to the original.
