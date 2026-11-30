# Feature Specification: Inspection AI Lineage

**Feature Branch**: `029-inspection-ai-lineage`

**Created**: 2026-11-30

**Status**: Implemented for 1.11.0

**Input**: User description: "Make the library strong for image inspection AI: record where patches come from, record model outputs against the original and model version, and export a verified dataset listing that AI training code can read."

## Clarifications

### Session 2026-11-30

- Q: How does Python training code read the listing? → A: Publish a language-neutral schema only; this repository ships no Python package.
- Q: What does a model-output record hold? → A: A storage reference to the prediction file plus a bounded summary (per-class counts and maximum score).
- Q: Are ground-truth label references in scope? → A: Yes, as references in the same shape as model outputs.
- Planning note: SC-003 amended because duplicate detection (FR-004) must remember one content identity per listed original; see research R5.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Export A Verified Dataset Listing (Priority: P1)

As an ML engineer building a defect-detection training set, I can export a listing of ingested originals and their derivatives that contains only originals whose stored copy was verified, so training code never reads an unverified or corrupted image and every sample is identified by content rather than filename.

**Why this priority**: The listing is the hand-off from ingest to training. Without it, every other lineage record stays inside the SDK and AI teams cannot use it.

**Independent Test**: Can be tested by exporting manifests that mix verified, unverified and failed-verification originals, then checking that the listing holds only the verified ones, reports how many were excluded and why, and can be read with a generic line-per-record JSON reader and the published schema.

**Acceptance Scenarios**:

1. **Given** manifests where some originals have passed stored-file verification and some have not, **When** a dataset listing is exported with defaults, **Then** only verified originals appear and the export result counts excluded originals by reason.
2. **Given** two manifests whose originals have the same whole-file checksum, **When** a listing is exported, **Then** the content appears once and the duplicate is reported rather than silently dropped.
3. **Given** an exported listing, **When** a consumer that does not use this SDK reads it with the published schema, **Then** every record validates and carries original identity, checksum, size, media type, storage reference and its derivatives.
4. **Given** an application explicitly opts in to unverified originals, **When** a listing is exported, **Then** those records are included and marked unverified.

---

### User Story 2 - Record Where A Patch Came From (Priority: P2)

As a pipeline developer cutting patches or tiles from a very large inspection image for model input, I can record the rectangle in the original's pixel coordinates (and pyramid level when applicable) that each patch covers, so a model finding on a patch can be traced back to the exact place on the original.

**Why this priority**: Inspection models rarely see whole multi-gigapixel images. Tracing a patch-level result back to the original is the core lineage need after export.

**Independent Test**: Can be tested by attaching patch derivatives with source regions to a manifest whose original dimensions are known, and checking that valid regions are stored, regions outside the original are rejected with a typed issue, and the original manifest is unchanged.

**Acceptance Scenarios**:

1. **Given** an original with known width and height, **When** a patch derivative is recorded with a region inside those bounds, **Then** the derivative stores the region and references the original's identity.
2. **Given** a region that extends outside the original, has non-positive size, or names a pyramid level the original does not have, **When** validation runs, **Then** a typed issue is reported and nothing is attached.
3. **Given** an original whose dimensions are unknown, **When** a patch region is recorded, **Then** the region is stored and validation reports that bounds could not be checked rather than guessing.

---

### User Story 3 - Record Model Outputs Against The Original (Priority: P3)

As an inspection AI team, I can record a model's output for an original or a patch as a derivative that names the model and model version, so I can tell which model produced which result and find results produced by a retired model version.

**Why this priority**: Results are only auditable when tied to both the exact input and the exact model. It builds on patch regions and is useful without dataset export.

**Independent Test**: Can be tested by recording model outputs for an original and for one of its patches, then checking that each output references its input's identity, the model name and version, a storage reference and an optional bounded summary, with no individual predictions.

**Acceptance Scenarios**:

1. **Given** an original and a patch derivative, **When** a model output is recorded for the patch, **Then** the output references the patch, the patch's original, and the model name and version.
2. **Given** a model output without a model name or version, **When** validation runs, **Then** a typed issue is reported.
3. **Given** model outputs from two model versions for the same input, **When** they are recorded, **Then** both are kept as separate derivatives and neither replaces the other.
4. **Given** a summary with more class entries than allowed, a negative count, or a score outside 0 to 1, **When** validation runs, **Then** a typed issue is reported.

---

### User Story 4 - Reference Ground-Truth Labels (Priority: P4)

As a team curating a training set, I can record a reference to the ground-truth labels for an original or a patch, naming the label set and its version and where the labels are stored, so each training sample pairs an exact image with an exact label version.

**Why this priority**: Training needs image and label pairs. It reuses the model-output shape, so it adds little once Story 3 exists.

**Independent Test**: Can be tested by recording label references for an original and a patch, exporting a listing, and checking that each record carries its label references with label set name, version and storage reference.

**Acceptance Scenarios**:

1. **Given** an original and a patch, **When** a label reference is recorded for the patch, **Then** it references the patch, the patch's original, the label set name and version.
2. **Given** two versions of the same label set for one input, **When** both are recorded, **Then** both are kept and the listing shows both.
3. **Given** a label reference without a label set name or version, **When** validation runs, **Then** a typed issue is reported.

### Edge Cases

- An original is re-uploaded after verification failed: only the verified upload appears in the default listing.
- A patch region is recorded against an original whose manifest is later superseded: validation reports the stale source identity, as for other derivatives.
- Very large datasets: export must handle tens of thousands of originals without holding every manifest in memory at once.
- Model names, versions, labels and storage hints are untrusted input and must not become paths or appear in default logs.
- A model output references a derivative that is not in the same manifest: validation reports a missing source.
- The listing must not embed image bytes, individual predictions or labels, presigned URLs or credentials.
- Who labeled an image may identify a person: label references carry only an application-supplied labeler reference, never personal data by default, and it is left out of default logs.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The SDK MUST export a dataset listing from a set of manifests as one self-contained record per original, readable without this SDK.
- **FR-002**: By default the listing MUST include only originals whose stored copy passed verification; the export result MUST count excluded originals by reason.
- **FR-003**: Applications MUST be able to opt in to unverified originals, and such records MUST be marked unverified.
- **FR-004**: The listing MUST identify each original by whole-file checksum and report duplicate content instead of silently dropping it.
- **FR-005**: Each listing record MUST carry original identity, checksum, size, media type, storage reference, verification state and the original's derivatives, including patch regions, model outputs and label references.
- **FR-006**: The listing format MUST be versioned and described by a published, language-neutral schema that standard tools in other languages, including Python, can validate against. This repository ships no reader for other languages.
- **FR-007**: Export MUST stream records so memory does not grow with the number of originals.
- **FR-008**: The SDK MUST let applications record a patch derivative with a source region in the original's pixel coordinates and an optional pyramid level.
- **FR-009**: Patch-region validation MUST report typed issues for non-positive size, regions outside known original bounds, and unknown pyramid levels, and MUST report "bounds not checked" when original dimensions are unknown.
- **FR-010**: The SDK MUST let applications record a model output as a derivative whose input is the original or one of its derivatives, naming the model and model version.
- **FR-011**: Model-output validation MUST report typed issues for a missing model name, missing model version, or an input that is not in the same manifest.
- **FR-012**: Model-output records MUST hold a storage reference to the prediction file and MAY hold a bounded summary of at most 64 class entries, each with a non-negative count and a maximum score from 0 to 1. Individual predictions MUST NOT be stored.
- **FR-013**: The SDK MUST let applications record a ground-truth label reference for the original or one of its derivatives, naming the label set and its version, a storage reference, and an optional application-supplied labeler reference. Label validation MUST report the same kinds of typed issues as FR-011.
- **FR-014**: Adding patch regions, model outputs, label references or exports MUST NOT change any original's identity, checksum, size, media type or preservation policy.
- **FR-015**: The SDK MUST NOT decode pixels, cut patches, run models, or read prediction or label files; those stay with the application.
- **FR-016**: Manifest changes MUST be additive so existing manifests stay valid without migration.
- **FR-017**: Default tests MUST run without models, GPUs, cloud credentials or network services.

### Key Entities *(include if feature involves data)*

- **Dataset Listing**: A versioned, line-per-record export of originals with their verification state and derivatives, plus a summary of excluded and duplicate originals.
- **Listing Record**: One original's content identity, storage reference, verification state, and derivatives.
- **Patch Region**: A rectangle in the original's pixel coordinates, with optional pyramid level, that a patch or tile derivative covers.
- **Model Output Derivative**: A derivative naming its input (original or derivative), model name, model version, a storage reference to the prediction, and an optional bounded summary.
- **Label Reference**: A derivative naming its input, label set name and version, a storage reference to the labels, and an optional labeler reference.
- **Export Summary**: Counts of included, excluded-by-reason and duplicate originals for one export.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In covered tests, 100% of unverified or failed-verification originals are excluded from a default listing and counted by reason.
- **SC-002**: A listing produced by the SDK validates against the published schema with a generic JSON Schema validator and no SDK code.
- **SC-003**: Exporting 50,000 originals keeps heap growth under 64 MB; memory grows only by one content identity per listed original, never with manifest or derivative contents.
- **SC-004**: Every patch-region, model-output and label-reference test leaves original identity, checksum, size, media type and preservation policy unchanged.
- **SC-005**: A developer can go from a model output or label to the exact region on the original in one lookup per link, with no filename matching.
- **SC-006**: Default verification commands pass without models, GPUs, credentials or network services.

## Assumptions

- The new APIs ship as an Experimental import path, like `provenance` and `workflow`, so they can change in a minor release.
- Patch regions use integer pixel coordinates of the original at full resolution, or of the named pyramid level.
- Model outputs and label references use the existing derivative status model: planned, created, failed.
- Training frameworks, labeling tools, model registries and dataset hosting services are out of scope; the listing is the integration point.
- Verification state comes from the existing stored-file verification, not a new check.
