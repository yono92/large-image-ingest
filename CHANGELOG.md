# Changelog

## 1.11.0 - 2026-11-30

- Add the Experimental `large-image-ingest/lineage` subpath for inspection AI pipelines: record patch source regions, model outputs (model name, version, bounded class summary) and ground-truth label references as derivatives, validate them with typed `lineage.*` codes, and stream a verified-only JSON Lines dataset listing. The listing schema ships at `large-image-ingest/schemas/dataset-listing.v1.schema.json`. Lineage is stored in `derivative.metadata.lineage`; core types and behavior are unchanged.
- Position the README for inspection AI data pipelines, add a React UI screenshot, and broaden the npm description and keywords.
- Create the GitHub Release from the version's CHANGELOG section after a tagged npm publish; the release workflow now fails before publishing when that section is missing. Releases for 1.9.0–1.10.1 were added by hand.

## 1.10.1 - 2026-11-20

- Publish a TypeDoc API reference to GitHub Pages from `main` (`npm run docs:api` builds it locally).
- Split the 14 source modules above 500 lines, including the verified-workflow state machine, into smaller internal modules; every source file is now under 500 lines. Public exports and types are unchanged.
- Record browser chunk-hashing measurements: WebCrypto about 4x faster than the built-in hasher in Chromium.

## 1.10.0 - 2026-11-19

- Add `overlapChecksum` to start sequential uploads while the whole-file checksum runs; the resume record is written once the checksum is known, and completion waits for it.
- Emit `resume:legacy-record` when a stored v0.1 or v0.2 resume record is resumed; 2.0.0 will stop reading these schemas.
- Run sequential and parallel transfer behind one internal engine interface, and split session start/resume flows and resume-record storage into their own modules.
- Report source files above 500 lines as CI warnings.
- Split the internal upload session into lifecycle, sequential transfer, parallel transfer and resume modules. Public API and behavior are unchanged.

## 1.9.2 - 2026-11-19

- Hash parallel upload chunks and parallel resume checks with WebCrypto when available (about 4x faster; blobs over 64 MiB and runtimes without WebCrypto keep the built-in hasher). Digests and evidence are unchanged.

## 1.9.1 - 2026-11-19

- Run the release workflow on Node.js 24, as npm Trusted Publishing requires Node.js 22.14.0 or newer. No SDK code changes from 1.9.0. First release published from CI with npm provenance.

## 1.9.0 - 2026-11-18

- Roughly triple built-in SHA-256 throughput (122 → about 340 MiB/s on Node.js, 256 MiB in memory) with identical digests; parallel chunk evidence uses the same implementation.
- Add `createNodeChecksumExecutor()` to `large-image-ingest/node` (`node:crypto`, 1,881 MiB/s on a 1 GiB file).
- Apply the verified workflow's `session.checksum` options (including an executor) when re-hashing the source on restart.
- Require a decimal tus `Upload-Offset`; values such as `0x10` or `1e3` now fail as `transport.offset_mismatch`.
- Refuse NAS finalization when a symlink inside the target root would place the file outside it, and accept in-root names that begin with `..`.
- Add a GitHub Actions release workflow that publishes with npm provenance; add a `size-limit` bundle-size gate to CI. 1.9.0 itself was published locally without provenance because npm Trusted Publishing was not yet accepting the workflow.
- Write example `bin` paths in the form npm 11 keeps when publishing.
- Declare Stable, Experimental and Compatibility import-path tiers; Experimental runtime exports carry `@experimental`.
- Shorten the README; move detailed feature sections unchanged to `docs/guide.md`; add `docs/glossary.md`.
- Move internal session helpers into separate modules with no public type or behavior change.
- Update development-only dependencies to resolve audit findings; SDK runtime dependencies remain empty.
- Gate CI and release on `npm audit --omit=dev`: the SDK ships no runtime dependencies, and a development-only `picomatch` advisory has no fixed version yet.

## 1.8.2 - 2026-10-12

- Document npm, pnpm, Yarn and Bun installation commands.
- Add read-only file-backed `--file` input to the minimal example, preserving original bytes and rejecting missing, empty, non-regular or changed sources.
- Provide portable minimal/verified example commands, help and safe actionable cause codes without exposing private source or error details.
- Qualify real npm/pnpm/Yarn PnP/Bun local package installations, ESM/CommonJS imports, absent optional peers and executable examples through a pinned CI consumer matrix; example execution remains Node.js 20+.
- Preserve local example disk synchronization under Yarn PnP using descriptor-based `fsync` instead of its unimplemented `FileHandle.sync` wrapper.
- Align README quick-start commands with compiled packaged examples and verify those commands in the isolated package consumer.
- Maintain development scripts, benchmarks, executable examples and conformance fixtures as strictly checked TypeScript sources.
- Compile packaged Node examples into `dist/examples/` and the browser checksum probe into `dist/benchmarks/`; generated JavaScript remains outside Git.
- Remove shell helpers from the working tree and remove CommonJS/ESM JavaScript and shell files from all branch/tag histories; keep the working-feature pointer local and untracked.
- Retain the historical adoption report and add a separately dated TypeScript-source measurement.

## 1.8.1 - 2026-10-07

- Start onboarding with a minimal upload and complete credential-free HTTP/filesystem examples using public package imports.
- Add a verified workflow example with persistent resume/checkpoint/evidence adapters, client reconstruction, independent stored verification and immutable evidence reload.
- Add explicit local first-time developer and known-project observations, safe reports and evaluation instructions without runtime telemetry or inferred adoption counts.
- Update development-only source-map-js and undici transitive dependencies to resolve audit findings; SDK runtime dependencies remain unchanged.

## 1.8.0 - 2026-09-18

- Add opt-in bounded parallel upload with requested concurrency 2–16, transport ceilings, canonical receipts, unique acknowledged-byte progress, attempt identity, fail-fast sibling interruption, and settled pause/cancel behavior.
- Add mandatory per-chunk SHA-256 evidence for parallel transfer, exact source/range/session bindings, Base64/hex normalization, typed integrity failures, and receipt verification that remains distinct from whole-file and stored-original verification.
- Add content-bound sparse resume schema `large-image-ingest.resume.v0.4`, rejecting source, chunk-plan, parallel-policy, integrity-policy, and evidence mutations before remote resume calls while retaining v0.1–v0.3 sequential behavior.
- Qualify S3 multipart parallel transfer with SHA-256 composite negotiation, signed part headers, matching response attestations, consecutive canonical completion, and credential-free conformance evidence; tus and NAS remain explicitly sequential.
- Add focused scheduling, integrity, restart, lifecycle-race, S3, compatibility, and 32-chunk latency qualification coverage.

## 1.7.0 - 2026-09-08

- Add the opt-in browser-safe `large-image-ingest/workflow` facade that orders explicit domain-policy evaluation, the existing authoritative resumable session, independent stored-original verification, provenance sealing, durable evidence persistence, and optional preservation.
- Add typed cross-stage states, terminal/recoverable results, compare-and-set workflow checkpoints, stable operation IDs, restart recovery, reconciliation, and stage-specific retry without duplicating upload authority.
- Add immutable `large-image-ingest.evidence-bundle.v1` dossier revisions with whole-file source identity, profile/transfer/verification/provenance/preservation references, exact-key validation, RFC 8785 SHA-256 integrity, safe summaries, and explicit disclosure exports.
- Add Node stored-file verification and new-output BagIt/OCFL workflow adapters with application-owned path resolution; no repository operation, OCFL append, retention, signing, or trusted-time claim is added.
- Add headless React workflow projections and a distinct verified-ingest panel/status/actions surface while preserving the existing controller and `InspectionUploadPanel` behavior.
- Add versioned workflow conformance, browser import/bounded-read gates, refreshed 1 GiB/3 GiB Node and Chromium evidence, and a workflow-based adoption candidate retaining adverse physical-line results.

## 1.6.0

- Add a versioned official transport-conformance catalog and safe qualification reports that compare S3 multipart, tus, and NAS by recovery and stored-integrity outcomes rather than protocol receipt shape.
- Keep conformance evidence-driven and opt-in for real targets; static capabilities, endpoint reachability, and source compatibility never imply a conformant result.
- Add deterministic representative targets, a bounded JSON report validator, ten-run retained evidence, and the `large-image-ingest/conformance` ESM/CJS subpath.
- Reconcile accepted-but-lost S3 completion responses, normalize tus `Upload-Expires` HTTP dates, and make repeated NAS finalize verify the stored target before returning prior authority.
- Add the opt-in `large-image-ingest/provenance` subpath with deterministic lifecycle entries, recovery/verification/derivative relationships, RFC 8785 canonical JSON SHA-256 integrity, external-attestation trust separation, safe summaries, explicit exports, and application-owned persistence.
- Add the Node-only `large-image-ingest/preservation` subpath with preflight mappings, deterministic safe paths, BagIt 1.0 and OCFL 1.1 streaming export, SHA-256 fixity validation, OCFL content deduplication, and integrity-protected ingest relationship sidecars.
- Stage preservation output in distinguishable incomplete directories, validate before promotion, and reject existing destinations or reconstructed mappings without verified source handles.
- Add the browser-safe `large-image-ingest/profiles` subpath with explicit semiconductor, microscopy, and satellite baseline v1 policies, deterministic SHA-256 policy identity, safe evidence-labelled outcomes, constrained derived policies, mappings, and categorized exceptions.
- Add optional passing profile bindings to upload sessions and safe profile references to resume v0.3 records, rejecting missing or changed policy identity before remote resume or acknowledged-byte reuse while preserving no-profile compatibility.
- Add a credential-free comparative adoption-evidence protocol, three executable reference candidates, fourteen controlled failure scenarios, 150 retained raw trials, bounded report validation, staleness detection, and claim-policy enforcement.
- Quantify an 85.71% reduction in application-owned lifecycle responsibilities and a 58.33% reduction in explicit configuration decisions for the frozen SDK binding while retaining the adverse physical-line result and full scenario parity.

## 1.5.0

- Bind new durable resume records to mandatory whole-file SHA-256 source identity in `large-image-ingest.resume.v0.3`, rejecting metadata-equal altered sources before remote recovery.
- Preserve validated v0.1/v0.2 readers with deterministic resumable, upgradeable, restart-only, expired, and incompatible outcomes and checkpoint-only safe promotion.
- Add cancelable checksum executors, monotonic bounded progress, isolated observers, and the ESM-only `large-image-ingest/browser` Worker executor with explicit inline fallback.
- Keep strong persistent identity when manifest checksum output is disabled and reuse one traversal when manifest checksum evidence is available.
- Report manifest producer version 1.5.0 independently from manifest schema v1 and enforce package/source version synchronization during build.
- Interpret snapshot and persistent recovery capabilities conservatively while preserving ordinary upload compatibility for custom transports without detailed flags.
- Redact v0.3 content identity, full recovery state, receipts, and provider evidence from safe diagnostics and first-party UI projections.
- Add a reproducible real-browser Worker checksum qualification gate and retain reviewed 1 GiB/3 GiB results covering digest verification, cancellation, main-thread responsiveness, and bounded page/process memory.

## 1.4.0

- Classify preflight policy rejection with the existing `validation.failed` error code.
- Add controller preparation phases and bounded checksum progress while preserving existing callbacks and upload authority.
- Add the optional `large-image-ingest/react-ui` panel, provider, hook, composable primitives, safe recovery and verification adapters, and opt-in prefixed stylesheet.
- Add a credential-free first-party React reference app and provider-neutral local infrastructure while retaining Uppy as an optional selection-only recipe.
- Add DOM accessibility, 320px/200%-zoom/reduced-motion browser, CSS boundary, package export, and stale async result regression gates.

## 1.3.1

- Prevent concurrent NAS chunk staging from losing acknowledged chunk records across gateway instances.
- Serialize same-session staging, finalization, cancellation, and expired cleanup through the existing shared lock contract without changing public types or error codes.
- Persist NAS session metadata through collision-resistant same-directory candidates and atomic promotion so failed updates preserve the previous committed state.
- Keep same-index replacement bytes and checksum metadata consistent and clean abandoned metadata and chunk candidates during later coordinated mutations.
- Preserve `large-image-ingest.nas-session.v0.1`, `large-image-ingest.nas-lock.v0.1`, and all existing NAS API signatures.

## 1.3.0

- Preserve successful remote completion when local resume cleanup fails.
- Isolate caller event and snapshot observer failures from upload control flow.
- Add typed non-fatal cleanup warnings and observer failure reporting.
- Add an optional React headless controller, provider, progress hook, and upload control hook.
- Add optional bounded TIFF and BigTIFF structural metadata probing without raster decoding.
- Add a credential-free HTTP interruption, durable resume, and stored-file verification release gate.
- Publish reproducible 1 GiB and 3 GiB benchmarks with timing, memory, retransmission, and integrity evidence.
- Clarify that React support is headless and TIFF support is metadata-only.

## 1.2.0

- Added versioned resume record integrity hardening for durable multipart recovery.
- Added persistent provider receipt storage and safe legacy resume handling.
- Added bounded runtime validation for untrusted resume records.
- Added granular transport capability reporting for snapshot and persistent resume support.
- Hardened NAS session creation and target handling against collisions and unsafe replacement.

## 1.1.1

- Polished README, changelog, and roadmap wording after the 1.1.0 release.
- Added project guidance requiring documentation/version alignment checks before npm publish.

## 1.1.0

- Added operational safety documentation and roadmap updates.
- Added safe diagnostics helpers for events, snapshots, resume records, and verification reports.
- Added configurable retry policy support for transient upload failures.
- Added an opt-in integration test harness for real TUS, S3-compatible, and NAS-backed paths.
- Added derivative manifest helpers for previews, thumbnails, tiles, metadata enrichments, and custom derivative references.
- Added browser-safe preview and thumbnail descriptor helpers that do not read, decode, rewrite, or embed original bytes by default.
- Added metadata enrichment and tile pyramid helpers for server-side or caller-owned image inspection outputs.
- Preserved the single-package subpath model while keeping derivative processing, storage, UI, and provider behavior adapter-owned.

## 1.0.0

- Promoted the core package API to a stable 1.0 release target.
- Added manifest schema `large-image-ingest.manifest.v1`.
- Added default whole-file SHA-256 checksum generation using bounded `Blob.slice` reads.
- Added required metadata and caller-provided image dimension validation.
- Added typed public errors with stable error codes.
- Added explicit upload session states, typed events, pause/resume, snapshots, and resume-from-snapshot support.
- Added optional transport hooks for snapshot resume and remote chunk skipping.
- Added ESM, CommonJS, and TypeScript declaration package entrypoints.
- Expanded tests for checksum, manifest v1, validation, session state, pause/resume, snapshot resume, abort, and package consumption.
