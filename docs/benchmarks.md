# Reference Integration And Benchmarks

`large-image-ingest` includes a repository reference harness that consumes the built public package entrypoints. It generates a deterministic source file, creates a checksum-backed manifest, uploads chunks through loopback HTTP into a filesystem staging target, forces one interruption after acknowledged progress, resumes from a JSON-backed durable record with a replacement session, completes once, and verifies the promoted target against the manifest.

The harness is validation infrastructure, not a production upload server. Executable code and generated fixtures stay outside the npm tarball; this methodology and result summary are packaged for npm readers.

## Comparative Adoption Evidence

The separate adoption-evidence runner compares the built verified-workflow binding with raw tus-style and raw S3-style reference compositions over one frozen, credential-free ingest journey. Its retained September 7, 2026 report contains three verified happy paths, 42/42 safe controlled candidate-scenario outcomes, and all 150 raw trials.

The SDK fixture owns 2 of 14 lifecycle responsibilities and 5 explicit configuration decisions, versus 14 responsibilities and 12 decisions in each generic fixture: reductions of 85.71% and 58.33% under unweighted frozen counts. The physical source-line result goes the other way and is retained: 250 workflow-binding lines versus 151 raw-tus and 154 raw-S3 lines. See [Comparative adoption evidence](adoption-evidence.md) and the [raw report](../benchmarks/results/2026-10-typescript-adoption-evidence.json) for boundaries, numerators, denominators, revisions, and limitations.

## November 2026 Rerun

Measured on November 30, 2026 from the released 1.11.0 commit (`c7f8ee6ea566`) on Node.js 22.14.0, macOS 27.2 arm64, Apple M5 with 10 logical CPUs, and 32 GiB system memory, with the default built-in JavaScript checksum:

| Item | 1 GiB run | 3 GiB run |
| --- | ---: | ---: |
| Upload chunk size | 8 MiB | 64 MiB |
| SHA-256 and manifest | 2,512.04 ms / 407.64 MiB/s | 7,499.62 ms / 409.62 MiB/s |
| HTTP transfer including resume | 5,271.03 ms / 194.27 MiB/s | 12,999.26 ms / 236.32 MiB/s |
| Peak JavaScript heap | 14.55 MiB | 13.10 MiB |
| Peak RSS | 212.97 MiB | 237.91 MiB |
| Acknowledged bytes retransmitted | 0 | 0 |
| Remote completion calls | 1 | 1 |
| Stored-file SHA-256 verification | Passed | Passed |

Raw results: [1 GiB](../benchmarks/results/2026-11-local-1g.json) and [3 GiB](../benchmarks/results/2026-11-local-3g.json). Hashing is about three times faster than the September rerun because of the 1.9.0 built-in SHA-256 changes; the Node-only `createNodeChecksumExecutor` was not used and is faster still.

## September 2026 Rerun

Feature 019 verification on September 7, 2026 used the pre-release Feature 019 working tree based on 1.6.0, before the package metadata was advanced to 1.7.0. It ran on Node.js 22.14.0, macOS 26.6 arm64, Apple M5 with 10 logical CPUs, and 32 GiB system memory:

| Item | 1 GiB run | 3 GiB run |
| --- | ---: | ---: |
| Upload chunk size | 8 MiB | 64 MiB |
| SHA-256 and manifest | 8,213.45 ms / 124.67 MiB/s | 23,913.82 ms / 128.46 MiB/s |
| HTTP transfer including resume | 11,497.15 ms / 89.07 MiB/s | 30,677.36 ms / 100.14 MiB/s |
| Peak JavaScript heap | 10.91 MiB | 11.07 MiB |
| Peak RSS | 194.23 MiB | 270.69 MiB |
| Acknowledged bytes retransmitted | 0 | 0 |
| Remote completion calls | 1 | 1 |
| Stored-file SHA-256 verification | Passed | Passed |

The retained [1 GiB](../benchmarks/results/2026-09-workflow-local-1g.json) and [3 GiB](../benchmarks/results/2026-09-workflow-local-3g.json) results exercise the existing authoritative session used by the workflow. The default no-preservation workflow adds no second whole-file read. Optional preservation was not enabled in these runs; its source read and destination validation are a separate Node-only handoff and are not included in the timing or memory values.

The same host's refreshed Chromium 151 Worker results were:

| Item | 1 GiB run | 3 GiB run |
| --- | ---: | ---: |
| Worker checksum | 4,361.60 ms / 234.78 MiB/s | 11,866.30 ms / 258.88 MiB/s |
| Main-thread maximum interval delay | 1.60 ms | 1.70 ms |
| Observed long tasks | 0 | 0 |
| Main-page heap start / peak | 1.96 / 1.96 MiB | 1.95 / 1.95 MiB |
| Chromium process-tree RSS start / peak | 290.48 / 437.88 MiB | 289.98 / 477.55 MiB |
| Cancellation result | `checksum.canceled` | `checksum.canceled` |
| Progress after cancellation | 0 events | 0 events |
| Completed SHA-256 | Verified | Verified |

Raw results: [1 GiB](../benchmarks/results/2026-09-workflow-browser-checksum-1g.json) and [3 GiB](../benchmarks/results/2026-09-workflow-browser-checksum-3g.json). These are environment observations, not universal browser guarantees.

## November 2026 Checksum Executors

Measured on 2026-11-18 with Node.js 22.14.0 and Playwright Chromium on Apple Silicon macOS with the default 4 MiB checksum chunk. Every executor matched the `node:crypto` digest.

| Executor | Runtime | Source | Throughput |
| --- | --- | --- | ---: |
| Built-in JavaScript, 1.8.2 | Node.js | 256 MiB in memory | 122 MiB/s |
| Built-in JavaScript, current | Node.js | 256 MiB in memory | about 340 MiB/s |
| Built-in JavaScript, current | Node.js | 1 GiB file (`fs.openAsBlob`) | 399 MiB/s |
| `createNodeChecksumExecutor` | Node.js | 1 GiB file (`fs.openAsBlob`) | 1,881 MiB/s |
| `createBrowserWorkerChecksumExecutor` | Chromium | 256 MiB in memory | 347 MiB/s |

A `hash-wasm` executor measured 323–364 MiB/s in the same Chromium run, no faster than the built-in Worker, so it was not added. Reading the next slice while hashing did not change the Node executor's 1 GiB file result (1,858 vs 1,881 MiB/s).

## November 2026 Parallel Chunk Hashing

Measured on 2026-11-19 with Node.js 22.14.0 on Apple Silicon macOS, hashing a 1 GiB file (`fs.openAsBlob`) in 8 MiB upload chunks, best of two runs:

| Work per chunk | Throughput |
| --- | ---: |
| Read only | about 4,700 MiB/s |
| Built-in JavaScript SHA-256 | about 420 MiB/s |
| WebCrypto SHA-256 (`crypto.subtle.digest`) | about 1,830 MiB/s |

The same comparison in headless Chromium 151 (256 MiB in memory, 8 MiB chunks, best of two runs, identical digests): WebCrypto about 1,580 MiB/s, built-in JavaScript about 390 MiB/s.

Reading costs about a tenth of built-in hashing, so reading each byte once for both the whole-file and chunk hashes was not pursued. `calculateBlobSha256` uses WebCrypto for blobs up to 64 MiB instead.

A faster browser whole-file hash was not pursued further: SHA-256 is sequential, so one file's digest cannot be split across Workers, WebCrypto cannot hash a stream, and `hash-wasm` was no faster than the built-in Worker. `overlapChecksum` (1.10.0) overlaps the hash with the upload instead.

## Recorded Runs

Feature 013 completion verification on August 31, 2026 used the 1.5.0 dirty working tree, Node.js 22.14.0, macOS 26.6.2 arm64, 10 logical CPUs, and 32 GiB system memory:

| Item | 1 GiB run | 3 GiB run |
| --- | ---: | ---: |
| Upload chunk size | 8 MiB | 64 MiB |
| SHA-256 and manifest | 6,825.30 ms / 150.03 MiB/s | 21,257.44 ms / 144.51 MiB/s |
| HTTP transfer including resume | 9,847.04 ms / 103.99 MiB/s | 26,959.10 ms / 113.95 MiB/s |
| Peak JavaScript heap | 10.31 MiB | 10.75 MiB |
| Peak RSS | 194.34 MiB | 267.48 MiB |
| Acknowledged bytes retransmitted | 0 | 0 |
| Stored-file SHA-256 verification | Passed | Passed |

These completion runs were recorded from command output and did not retain generated fixtures or raw JSON result files. They validate current v0.3 identity, interruption/recovery, fixed-size checksum reads, and stored-original verification on the Node reference path. They do not measure a real browser event loop or prove the browser-specific 100 ms responsiveness target.

### Browser Worker Qualification

Feature 013 also retained real Chromium runs of the packaged `large-image-ingest/browser` Worker executor. Each run selected a real sparse `File`, read and hashed every logical byte through 4 MiB slices, verified the result against an independently calculated SHA-256, exercised cancellation after 64 MiB, and sampled the main page plus Chromium process tree:

| Item | 1 GiB run | 3 GiB run |
| --- | ---: | ---: |
| Worker checksum | 3,841.20 ms / 266.58 MiB/s | 11,503.00 ms / 267.06 MiB/s |
| Main-thread maximum interval delay | 1.10 ms | 2.00 ms |
| Observed long tasks | 0 | 0 |
| Main-page heap start / peak | 1.95 MiB / 1.95 MiB | 1.95 MiB / 1.95 MiB |
| Chromium process-tree RSS start / peak | 290.53 MiB / 405.78 MiB | 290.94 MiB / 497.02 MiB |
| Chromium RSS growth | 115.25 MiB | 206.08 MiB |
| Cancellation result | `checksum.canceled` | `checksum.canceled` |
| Progress after cancellation | 0 events | 0 events |
| Completed SHA-256 | Verified | Verified |

The retained [1 GiB](https://github.com/yono92/large-image-ingest/blob/main/benchmarks/results/2026-08-browser-checksum-1g.json) and [3 GiB](https://github.com/yono92/large-image-ingest/blob/main/benchmarks/results/2026-08-browser-checksum-3g.json) results use schema `large-image-ingest.browser-checksum-benchmark.v1`. The gate fails if progress is non-monotonic, the Worker returns after cancellation, the digest differs, the result reports a slice other than 4 MiB, a measured main-thread task reaches 100 ms, main-page heap grows by 64 MiB or more, or Chromium process-tree RSS grows by 512 MiB or more.

These runs used Chromium 151.0.7922.34 on the same August 31, 2026 macOS arm64 host. Process-tree RSS includes fixed browser overhead and Worker runtime memory; the conservative fixed ceiling demonstrates bounded behavior for these sizes, not an exact allocation profile or a universal device guarantee.

### Historical 1.3.0 Baseline

Measured on July 13, 2026 from the `1.3.0` working tree:

| Item | 1 GiB run | 3 GiB run |
| --- | ---: | ---: |
| Source size | 1,024 MiB | 3,072 MiB |
| Upload chunk size | 8 MiB | 64 MiB |
| Checksum read size | 4 MiB | 4 MiB |
| Forced interruption | After 16 MiB | After 128 MiB |
| Fixture generation | 16,015.47 ms | 23,611.36 ms |
| SHA-256 and manifest | 24,894.93 ms / 41.13 MiB/s | 55,250.04 ms / 55.60 MiB/s |
| HTTP transfer including resume | 28,539.45 ms / 35.88 MiB/s | 59,179.20 ms / 51.91 MiB/s |
| End-to-end harness time | 70,442.06 ms | 141,540.39 ms |
| Peak JavaScript heap | 11.42 MiB | 12.95 MiB |
| Peak RSS | 176.40 MiB | 185.64 MiB |
| Peak external memory | 119.96 MiB | 135.87 MiB |
| Peak array-buffer memory | 100.10 MiB | 128.81 MiB |
| Acknowledged bytes retransmitted | 0 | 0 |
| Remote completion calls | 1 | 1 |
| Stored-file SHA-256 verification | Passed | Passed |

Environment:

- Windows `10.0.26200`, x64
- Node.js `v24.17.0`
- Intel Core Ultra 5 115U, 10 logical processors
- 15.56 GiB system memory

The raw [1 GiB](https://github.com/yono92/large-image-ingest/blob/main/benchmarks/results/2026-07-local-1g.json) and [3 GiB](https://github.com/yono92/large-image-ingest/blob/main/benchmarks/results/2026-07-local-3g.json) results use schema `large-image-ingest.benchmark.v1` and record timing, memory, recovery, integrity, configuration, and environment values.

These historical runs predate the 1.5.0 browser Worker and v0.3 source-identity release. They prove bounded Node slice processing and stored-file integrity for their recorded version, but they are not evidence for browser main-thread responsiveness or Feature 013 cancellation. Use the separately retained browser qualification above for those claims.

## Reproduce

Run the bounded 64 MiB release gate:

```bash
npm run build
npm run test:reference
```

Generate a 1 GiB result:

```bash
npm run benchmark:local -- --size-mib 1024 --output benchmarks/results/local-1g.json
```

Run a larger local scenario below the Node file-backed Blob limit when sufficient disk space and time are available:

```bash
npm run benchmark:local -- --size-mib 3072 --chunk-mib 64 --output benchmarks/results/local-3g.json
```

The command creates source, staging, target, and resume files under one operating-system temporary directory. It removes them in `finally` on success or failure unless `--keep-artifacts` is supplied.

Run the bounded browser Worker release gate:

```bash
npm run test:browser-checksum
```

Retain full-size browser qualification results when sufficient disk, memory, and time are available:

```bash
npm run benchmark:browser-checksum -- --size-mib 1024 --output benchmarks/results/browser-checksum-1g.json
npm run benchmark:browser-checksum -- --size-mib 3072 --output benchmarks/results/browser-checksum-3g.json
```

The browser runner creates a temporary sparse source, serves the built ESM entrypoint over loopback HTTP, sets that source on a real file input, and removes the source and browser process in `finally`. It does not retain the source digest in its report.

## What This Proves

- The built package can process a 3 GiB file through bounded Blob slices without source-size-linear JavaScript heap growth in the recorded environment.
- A durable record retains two acknowledged chunk receipts across creation of a replacement ingest session.
- Resume skips acknowledged chunks, and the reference target observes zero duplicate bytes.
- Remote completion occurs once.
- The promoted target matches manifest size and whole-file SHA-256.
- The same 64 MiB correctness path runs in CI and before publish without credentials.
- The packaged browser Worker hashes real 1 GiB and 3 GiB `File` inputs with fixed slices, monotonic progress, verified output, responsive cancellation, and no measured 100 ms main-thread task in the recorded environment.
- Main-page heap and Chromium process-tree RSS remain within fixed, source-size-independent qualification ceilings for both recorded browser sizes.

## Limitations

- Loopback HTTP and local filesystem throughput do not predict remote tus, S3-compatible, or mounted NAS throughput.
- The client and reference server run in one Node.js process, so memory measurements cover the complete harness rather than browser-only client memory.
- Results vary with CPU, filesystem, Node.js version, power policy, security software, and concurrent system load.
- The run replaces the ingest session object but does not restart the reference server process.
- The local Node file-backed Blob path is limited to less than 4 GiB because current Node behavior truncates larger sizes and offsets. Files at 4 GiB and above require a real browser File or provider-specific integration run.
- Real-provider offset, CORS, multipart lifecycle, and mount semantics remain explicit opt-in integration targets.
- Browser qualification uses a sparse zero-filled file to reduce fixture creation cost. Chromium still reads and hashes every logical byte, but this does not model storage media with different read behavior.
- Chromium process-tree RSS is a coarse operating-system sample that includes the browser, renderer, Worker, and fixed runtime overhead. It is deliberately not presented as Worker-only memory.
- The heartbeat and Long Tasks API observations support the recorded responsiveness claim but do not prove behavior on every browser, device, power policy, or concurrent workload.

These results are evidence for the recorded configuration, not a universal performance guarantee.
