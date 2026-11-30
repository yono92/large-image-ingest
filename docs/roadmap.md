# Roadmap

This roadmap captures minor-release work after 1.0.0. Items here are not committed implementation scope until they have their own Spec Kit artifacts.

## 1.11.0 Included - Inspection AI Data Lineage

Position the SDK as the ingest layer for inspection AI pipelines. Spec Kit artifact: [Inspection AI lineage](../specs/029-inspection-ai-lineage/spec.md).

- [x] State in the README what the SDK already gives AI pipelines, without claiming model features.
- [x] Record the source region of a patch or tile cut from an original.
- [x] Record model outputs as derivatives linked to the original and the model version.
- [x] Reference ground-truth label sets by name and version.
- [x] Export a verified dataset listing that training code in any language can read.
- [ ] Collect an inspection AI team's feedback before promoting `lineage` to Stable.

## 1.9.0–1.10.1 Included - Hash Performance, Release Integrity And Scope

Work through 1.10 only makes existing behavior faster, verifiable and easier to adopt; 1.10.0's one new option, `overlapChecksum`, removes the wait for hashing.

Spec Kit artifacts:

- [Hash performance, release integrity and scope clarity](../specs/024-hash-release-scope/spec.md)
- [WebCrypto chunk hashing](../specs/025-webcrypto-chunk-hash/spec.md)
- [Session module split](../specs/026-session-module-split/spec.md)
- [Checksum/upload overlap and legacy resume notice](../specs/027-overlap-and-legacy-notice/spec.md)
- [API reference and module size](../specs/028-api-reference-and-module-size/spec.md)

- [x] Add a provenance release workflow; fail CI when the `core` bundle grows more than 10%.
- [x] Publish with provenance through npm Trusted Publishing (from 1.9.1; 1.9.0 was published locally).
- [x] Triple built-in SHA-256 throughput and add a `node:crypto` executor.
- [x] Declare Stable, Experimental and Compatibility import-path tiers; tag Experimental exports.
- [x] Shorten the README to install, first upload, executors and tiers; move details to the feature guide.
- [x] Extract session retry, receipt and snapshot helpers without behavior change.
- [x] Hash parallel chunks with WebCrypto (about 4x faster); a single shared read was measured and not pursued (spec 025).
- [x] Opt-in hash/upload overlap for sequential upload (spec 027); parallel upload still waits for source identity.
- [x] Announce removal of v0.1/v0.2 resume reading in 2.0.0 with a `resume:legacy-record` event.
- [x] Decide v0.1/v0.2 resume records: v0.3 and v0.4 replace them; reading them is removed in 2.0.0.
- [x] Check faster browser whole-file hashing: one SHA-256 cannot be split across Workers and WASM was no faster, so browsers use `overlapChecksum` to hide the wait instead.
- [x] Split the session class into lifecycle, sequential, parallel and resume modules (spec 026).
- [x] Give both transfer engines one internal interface; warn in CI when a source file passes 500 lines.
- [x] Publish an API reference site (TypeDoc on GitHub Pages).
- [x] Keep every source module under 500 lines without changing public exports (spec 028).
- [x] Measure WebCrypto chunk hashing in a browser.
- [ ] Collect a real-environment adoption case.

Consider separate `@large-image-ingest/*` packages only after 2.0 and only once Experimental paths have users.

## 1.8.2 Included - Tooling And Onboarding Maintenance

Spec Kit artifacts:

- [TypeScript tooling sources](../specs/022-typescript-tooling/spec.md)
- [Real-file onboarding and package portability](../specs/023-onboarding-portability/spec.md)

- [x] Maintain development tools and example sources in strictly checked TypeScript while shipping compiled Node examples.
- [x] Document npm, pnpm, Yarn and Bun installation commands.
- [x] Accept local originals in the minimal example with bounded reads and independent stored verification.
- [x] Provide portable example commands, help and safe cause-specific failure guidance.
- [x] Test actual installations through four pinned managers including Yarn PnP in CI.
- [x] Align README commands with packaged example paths and check them during packed-consumer verification.
- [x] Preserve historical adoption evidence and retain the separate TypeScript-source comparison.

## 1.8.1 Included - Executable Onboarding And Adoption Validation

Spec Kit artifacts:

- [Executable onboarding and adoption validation](../specs/021-onboarding-adoption/spec.md)

- [x] Put a runnable minimal original-preserving upload first in the README.
- [x] Supply complete HTTP/filesystem workflow examples with client reconstruction, stored verification and persisted evidence.
- [x] Add local developer-trial and known-project observations with safe aggregate reporting and explicit unknown population counts.
- [x] Verify both shipped examples in an isolated packed consumer.

Real external developer trials and project observations remain to be collected; the tooling does not establish adoption or ease of use by itself.

## 1.8.0 Included - Parallel Upload Integrity

Spec Kit artifacts:

- [Parallel upload integrity](../specs/020-parallel-upload-integrity/spec.md)

- [x] Add opt-in bounded concurrency 2–16 with one authoritative lifecycle, unique progress, canonical receipts, and exactly-once completion.
- [x] Define mandatory local SHA-256 chunk evidence and matching remote attestation for qualified transports without conflating it with whole-file verification.
- [x] Add sparse content-bound resume v0.4 with parallel/integrity policy identity and pre-mutation validation.
- [x] Settle pause, cancel, retry, and permanent-failure races before publishing stable outcomes.
- [x] Qualify provider-neutral and S3 parallel behavior while retaining tus and NAS as explicit sequential paths.
- [x] Add focused compatibility, integrity, resume, race, conformance, and deterministic 32-chunk latency evidence.

## 1.7.0 Included - Verified Ingest Control Plane

Spec Kit artifacts:

- [Verified ingest workflow](../specs/019-verified-ingest-workflow/spec.md)

- [x] Add one browser-safe orchestration facade over explicit profile evaluation, manifest creation, the authoritative resumable session, stored-original verification, provenance sealing, and durable evidence persistence.
- [x] Add typed authority states, process-restart checkpoints, stable operation IDs, reconciliation, and stage-specific retry without a second upload state machine.
- [x] Add immutable evidence-bundle v1 revisions with safe summaries, explicit export, mutation validation, and separate integrity/actor/time trust.
- [x] Add optional preservation handoff after durable evidence, with revision-2 finalization that never repeats a completed handoff.
- [x] Add thin Node verification/preservation adapters and React headless/ready-made projections while preserving existing subpaths.
- [x] Retain credential-free conformance, 1 GiB/3 GiB Node/Chromium measurements, adoption evidence, and explicit scope/non-claim documentation.

## 1.6.0 Included - Official Transport Conformance

Spec Kit artifacts:

- [Official transport conformance](../specs/014-transport-conformance/spec.md)
- [Comparative adoption evidence](../specs/018-adoption-evidence/spec.md)

- [x] Define one versioned, provider-neutral catalog and bounded qualification report.
- [x] Run the applicable recovery, integrity, completion, cancellation, and cleanup scenarios through the official S3 multipart, tus, and NAS paths.
- [x] Require behavioral evidence for positive capabilities and keep skipped or unsupported behavior explicit.
- [x] Replace endpoint reachability preflights with an exact opt-in real-target driver and safe output boundary.
- [x] Retain a deterministic ten-run, three-target credential-free release report.
- [x] Add an opt-in versioned provenance artifact separate from manifests and operational resume state.
- [x] Protect authoritative provenance fields with RFC 8785 canonicalization and SHA-256 while keeping external trust application-owned.
- [x] Add safe summary, explicit disclosure export, cross-artifact validation, and non-authoritative persistence contracts.
- [x] Add BagIt 1.0 and OCFL 1.1 preflight mappings, streaming new-output exporters, and independent validators.
- [x] Preserve original/derivative/provenance identity through deterministic paths and an integrity-protected relationship sidecar.
- [x] Keep interrupted output isolated and reject existing destinations, imports, repository history changes, and multi-version synchronization.
- [x] Add explicit versioned semiconductor, microscopy, and satellite validation baselines with deterministic effective-policy identity.
- [x] Add constrained derived profiles, metadata mappings, and categorized exceptions without mutating published baselines.
- [x] Bind passing profile evaluations to upload sessions and reject profile changes before persistent resume mutation.
- [x] Publish a frozen three-candidate implementation/responsibility comparison with all adverse and parity results retained.
- [x] Run fourteen controlled failure scenarios, retain 150 raw trials, validate safe output, and prohibit unsupported production extrapolation.

## 1.5.0 Included - Persistent Source Identity And Responsive Checksum

Spec Kit artifacts:

- [Persistent source identity and responsive checksum](../specs/013-persistent-source-identity/spec.md)

- [x] Bind persistent resume to exact whole-file content identity before remote recovery or acknowledged-byte skipping.
- [x] Add cancelable bounded checksum execution and an official ESM browser Worker subpath with explicit fallback.
- [x] Retain reviewed 1 GiB and 3 GiB browser Worker qualification evidence for digest accuracy, cancellation, responsiveness, and bounded memory.
- [x] Preserve safe v0.1/v0.2 discovery, deterministic compatibility outcomes, and checkpoint-only migration to v0.3.
- [x] Align manifest producer release metadata and conservative transport recovery capabilities without breaking ordinary custom uploads.

## 1.4.0 Included - First-Party Inspection Upload UI

Spec Kit artifacts:

- [First-party inspection upload UI](../specs/012-first-party-react-ui/spec.md)

- [x] Correct typed validation presentation and expose source preparation progress from the headless controller.
- [x] Ship an optional `react-ui` surface with a complete panel, composable primitives, opt-in CSS, and no Uppy runtime dependency.
- [x] Present safe resume choices and application-supplied stored-object verification without duplicating controller authority.
- [x] Add an official credential-free React reference experience covering upload, pause, reload, resume, cancellation, failure, and verification.
- [x] Keep Uppy as an optional integration recipe and evaluate a dedicated adapter only from observed API friction.

## 1.4.0 Included - Uppy UI Composition Validation

Spec Kit artifacts:

- [Uppy UI integration](../specs/011-uppy-ui-integration/spec.md)

- [x] Define Uppy as selection UI while preserving one authoritative SDK upload lifecycle.
- [x] Add a credential-free React example with real local transfer, recovery, cancellation, and verification.
- [x] Record observed API friction and defer an official Uppy adapter when public APIs remain sufficient.
- [x] Produce a separate review-ready tus-js-client transport brief without adding its dependency or export.

## 1.3.1 Included - NAS Concurrency Integrity

Spec Kit artifacts:

- [NAS concurrency integrity](../specs/010-nas-concurrency-integrity/spec.md)

- [x] Serialize same-session NAS staging, finalization, cancellation, and expired cleanup across gateway instances.
- [x] Atomically promote collision-resistant metadata candidates while preserving the last committed session state.
- [x] Keep same-index replacement bytes and metadata consistent and clean abandoned candidates safely.
- [x] Preserve existing NAS public APIs, error codes, and v0.1 session and lock schemas.

## 1.1.0 Included - Operational Safety And Derivative Foundations

Spec Kit artifacts:

- [Operational safety](../specs/003-operational-safety/spec.md)
- [Derivatives and preview foundations](../specs/004-derivatives-preview-foundations/spec.md)

- [x] Add safe summaries for events, snapshots, resume records, and verification reports.
- [x] Add configurable retry policy support for transient upload failures.
- [x] Add opt-in integration harness for real TUS, S3-compatible, and NAS-backed paths.
- [x] Specify browser-safe derivative manifest entries for previews, thumbnails, and tile metadata without mutating the original.
- [x] Add preview/thumbnail/tile package boundaries under the adapter model.
- [x] Define image metadata enrichment boundaries for formats where dimensions are caller-provided or server-derived.
- [x] Decide whether preview generation belongs in browser helpers, Node helpers, or both.
- [x] Add tests proving derivatives are separately referenced and never replace original manifest identity.
- [x] Update README examples for derivative references once the public contract is specified.

## 1.2.0 Included - Resume Integrity Hardening

Spec Kit artifacts:

- [Resume integrity hardening](../specs/005-resume-integrity-hardening/spec.md)

- [x] Persist authoritative chunk receipts in versioned resume records.
- [x] Resume S3 multipart uploads after restart without caller-managed snapshots.
- [x] Validate untrusted resume records before chunk skipping or transport calls.
- [x] Report snapshot and persistent resume capabilities separately for official transports.
- [x] Reject unsafe NAS session collisions and existing finalize targets.

## 1.3.0 Included - Integrity, React, And TIFF Foundations

Spec Kit artifacts:

- [Completion integrity](../specs/006-completion-integrity/spec.md)
- [React headless adapter](../specs/007-react-headless/spec.md)
- [TIFF and BigTIFF metadata probe](../specs/008-tiff-metadata-probe/spec.md)
- [Reference integration and benchmarks](../specs/009-reference-integration-benchmarks/spec.md)

- [x] Preserve successful remote completion across local resume cleanup failures.
- [x] Isolate event and snapshot observer failures from upload control flow.
- [x] Expose typed non-fatal cleanup and observer failure signals.
- [x] Add optional React headless hooks over the framework-agnostic session contract.
- [x] Add TIFF and BigTIFF metadata probing without decoding image pixels.
- [x] Add a credential-free HTTP interruption, durable resume, and stored-file verification release gate.
- [x] Publish reproducible 1 GiB and 3 GiB timing, memory, retransmission, and integrity evidence.

## Future TODO - Package Evolution

- [ ] Assess whether scoped packages are needed after 1.1 API growth.
- [x] Promote styled upload components into formal scope after headless adapter usage stabilized; implementation is tracked by feature 012.

## Parking Lot

- [ ] Provider-specific AWS S3 package if the generic S3-compatible multipart adapter becomes too broad.
- [ ] Dedicated migration guide if subpath exports move to scoped packages.
