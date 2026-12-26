# 07 — System Architecture

## 1. Architecture Overview

Flutter provides the desktop interface. It loads a Go shared library through Dart FFI. Go manages
local jobs and storage. A persistent Python worker runs analysis from ingestion through the evidence gate. Flutter presents the result,
including a screening score when the evidence gate accepts the recording.

## 2. Architectural Layers

| Layer | Name | Responsibility |
|---|---|---|
| L1 | Ingestion & Canonicalisation | Accept multi-format input; resolve channel names to canonical montage; validate schema |
| L2 | Quality Assessment | Compute Artifact Quality Index; detect flatline, clipping, blink burden, muscle burden |
| L3 | Preprocessing & Spectral | Trend removal, bad-channel rule, band separation, SpecParam fit |
| L4 | Connectivity & Geometry | Joint Löwdin orthogonalisation, envelope correlation, SPD guard, tangent projection, alignment |
| L5 | Representation & Encoders | Dual-path fusion; five-lobe GATv2; parallel temporal encoder |
| L6 | Calibration & Evidence Gate | Probability calibration; abstention decision; operating-point selection |
| L7 | Presentation | Three panels: screening, reliability, topology |

Supporting cross-cutting concerns: reproducibility ledger (versions, config hash, checkpoint hash,
seed), attrition recorder (per-group exclusion accounting), and connectivity-integrity recorder (SPD
correction statistics).

## 3. Major Components and Responsibilities

### 3.1 Ingestion Component

- Accepts `.csv`, `.set`, `.bdf`, `.edf`, `.fif`.
- Resolves channel names through a bidirectional mapping: modern 10–20 (`T7`, `T8`, `P7`, `P8`),
  legacy 10–20 (`T3`, `T4`, `T5`, `T6`), and 128-channel net names (`E11`→`Fz`, `E45`→`T7`, `E129`→`Cz`,
  `E22`→`Fp1`).
- Emits a matrix in fixed canonical 19-channel order and a provenance record.
- Rejects or imputes missing channels; imputation is recorded.

### 3.2 Quality Component

- Computes band-limited power ratios: muscle-band to low-band ratio, blink-band amplitude, global
  amplitude dispersion.
- Detects flatline and clipping.
- Emits a scalar AQI and a per-window quality vector.

### 3.3 Preprocessing Component

- Trend removal (high-pass / detrend).
- Reference bad-channel rule: robust deviation (median absolute deviation z > 5.0), maximum neighbour
  correlation < 0.40, predictability R² < 0.75, flatline variance < 1e-10.
- Band separation into contiguous, non-overlapping clinical bands.
- SpecParam fit over 1–40 Hz with an R² ≥ 0.85 acceptance criterion; emits exponent χ and offset A.

### 3.4 Connectivity Component

- Global joint Löwdin orthogonalisation of the channel matrix.
- Hilbert envelope extraction.
- Envelope Pearson correlation → connectivity matrix.
- SPD guard: eigendecomposition, clipping at ε = 1e-6, recording L1 correction magnitude.

### 3.5 Geometry Component

- Fréchet (geometric) mean of a set of covariance matrices.
- Tangent-space projection at the reference.
- Alignment arms: none, Euclidean alignment, Riemannian re-centering, band-limited Riemannian.

### 3.6 Representation Component

- Trait path: aperiodic exponent per channel as gain-invariant node priors.
- State path: aligned dynamic connectivity, windowed.
- Fusion: concatenation with a learned combination layer.

### 3.7 Encoder Component

- Spatial: five-lobe, 19-node GATv2 with learnable sparse edge gate.
- Temporal: parallel Transformer encoder and bidirectional GRU over 10-window sequences.
- Output: participant-level embedding.

### 3.8 Decision Component

- Calibration (probability mapping; Brier and ECE monitored).
- Operating-point selection at a target sensitivity.
- Evidence gate: accept/abstain from AQI and a coverage target.

### 3.9 Presentation Component

- Panel 1: index, operating point, PPV at 5%/10%, abstention state, plain-language summary.
- Panel 2: risk–coverage curve, per-group attrition table, window timeline, reproducibility badge,
  connectivity-integrity line.
- Panel 3: 19-node scalp graph coloured by exponent, pruned by learned gate, split-half stability
  metric.

## 4. Interfaces

| Interface | Producer → Consumer | Payload |
|---|---|---|
| I1 | Ingestion → Quality, Preprocessing | Canonical matrix, provenance record |
| I2 | Quality → Decision, Presentation | AQI scalar, per-window quality vector |
| I3 | Preprocessing → Connectivity, Representation | Band-limited signals, exponent/offset arrays |
| I4 | Connectivity → Geometry | Connectivity matrices, SPD correction statistics |
| I5 | Geometry → Representation | Tangent vectors, aligned matrices |
| I6 | Representation → Encoder | Fused node features, edge weights |
| I7 | Encoder → Decision | Participant-level embedding |
| I8 | Decision → Presentation | Probability, evidential state, operating point |
| I9 | All → Presentation | Integrity statistics, attrition records, ledger |

## 5. Dependencies

- Ingestion depends on the canonical montage definition.
- Connectivity depends on preprocessing output and on the orthogonalisation routine.
- Representation depends on both the exponent array (trait) and the geometric pipeline (state); a
  failure of the SpecParam acceptance criterion degrades the trait path and must be handled explicitly
  rather than silently substituted.
- Encoder depends on graph construction from the montage.
- Calibration and thresholds are fitted within each outer fold's development data. The outer test
  fold supplies the held-out evaluation.

## 6. Communication Mechanisms

```mermaid
flowchart LR
    UI[Flutter desktop] <-->|Dart FFI| GO[Go shared library]
    GO <-->|JSON-RPC over stdio| PY[Python EEG worker]
    GO <--> DB[(SQLite)]
    GO --> REPORTS[Local JSON reports]
    PY --> EEG[Local EEG recordings]
    PY --> MODEL[Versioned model bundle]
```

| Boundary | Contract | Responsibility |
| --- | --- | --- |
| Flutter ↔ Go | C-compatible exports called through Dart FFI | Submit an analysis, retrieve progress and results, request cancellation, and list prior runs. Go returns a job ID promptly so EEG processing stays off the UI thread. |
| Go ↔ Python | JSON-RPC 2.0 messages over the worker's stdin and stdout | Go sends job IDs and resolved local recording paths. Python reports readiness, progress, and structured results. |
| Go ↔ SQLite and files | `database/sql` and local storage | Go owns job state, recording references, report metadata, and durable reports. |
| Inside Python | In-memory arrays and typed records | Run the EEG pipeline with the model and configuration loaded by the worker. |

Flutter loads the Go library in its process. Go starts the bundled Python executable and waits for
readiness after the worker loads its model. The worker remains available for subsequent recordings.
Go writes one UTF-8 JSON-RPC message per line to stdin and reads responses and notifications from
stdout. Request IDs match responses to calls. Progress notifications carry the Go job ID, and worker
logs use stderr. Raw EEG samples stay in local files that Python reads directly. These two
interfaces use FFI and OS pipes, so the desktop workflow requires no listening port.

Go owns cancellation and worker shutdown. The worker needs to cooperate to interrupt an active
analysis gracefully. If it stalls or exits, Go resolves the affected job state and can start a fresh
worker for later jobs. On app close, Go stops and reaps the worker.

Track execution status separately from the screening verdict. A completed analysis may contain a score
or an insufficient-evidence result. Invalid input and worker errors are failed jobs, and cancelled jobs
have their own state. Go marks a job complete after its report has been saved. Flutter renders the
stored results and model-card metrics returned by Go. [Data and storage](11_Data_and_Information_Flow.md)

## 7. Input/Output Relationships

**Input.** One recording: multichannel time series plus sampling rate and channel labels.

**Intermediate.** Canonical matrix; AQI; filtered bands; exponent/offset arrays; connectivity matrices;
tangent vectors; node features; edge weights; participant embedding.

**Recording output.** The result includes the screening verdict, a score when available, reason codes,
the quality timeline, SPD integrity statistics, the graph and its stability, and model provenance.

**Cohort output.** The evaluation report records the operating point, PPV at 5% and 10% prevalence,
risk–coverage curves, and attrition by group. The workbench displays these metrics with their model
version and evaluation cohort.

## 8. Architecture Diagram

The diagram below shows the scientific pipeline. The desktop process layout is in section 6.
See also [the expanded pipeline diagram](diagrams/system_architecture.mmd).

```mermaid
graph TD
    IN["EEG Recording<br/>.csv .set .bdf .edf .fif"] --> L1["L1 Ingestion &<br/>Canonicalisation"]
    L1 --> L2["L2 Quality Assessment<br/>(AQI)"]
    L1 --> L3["L3 Preprocessing &<br/>Spectral (SpecParam)"]
    L2 --> L4
    L3 --> L4["L4 Connectivity &<br/>Geometry<br/>Löwdin oAEC · SPD Guard · Tangent"]
    L3 --> L5T["Trait Path<br/>aperiodic exponent nodes"]
    L4 --> L5S["State Path<br/>aligned dynamic connectivity"]
    L5T --> L5["L5 Dual-Path Fusion"]
    L5S --> L5
    L5 --> E1["5-Lobe GATv2<br/>Spatial Encoder"]
    E1 --> E2["Parallel Temporal<br/>Transformer + BiGRU"]
    E2 --> L6["L6 Calibration &<br/>Evidence Gate"]
    L2 --> L6
    L6 --> P1["Panel 1<br/>Screening Result"]
    L6 --> P2["Panel 2<br/>Reliability Report"]
    E1 --> P3["Panel 3<br/>Topology View"]
    L4 --> P2
    L2 --> P2

    style L6 fill:#ffe6cc
    style P2 fill:#d5e8d4
```

## 9. Architectural Constraints

1. No component may emit a diagnostic label; the decision component's codomain is
   (probability, evidential state).
2. No matrix may enter a geometric operation without passing the SPD guard.
3. Calibration statistics are computed only on training folds; test-fold statistics are never used.
4. The presentation layer is read-only over the result record; it performs no inference.
5. Every output record carries a reproducibility ledger.


## 10. Planned repository layout

```text
egst-net/
├── cmd/egst-net/        # Standalone Go development and diagnostics entry point
├── bind/desktop/        # C-compatible desktop exports built as a Go shared library
├── internal/            # Go jobs, storage, local files, and Python worker supervision
├── ui/flutter/          # Flutter desktop app and Dart FFI bindings
├── engine/              # Python EEG worker, preprocessing, and inference
├── scripts/             # Existing research and evaluation scripts
├── results/             # Existing benchmark outputs
├── workbench/           # Existing transcript research prototype
└── Project_Knowledge_Base/
```

The desktop app loads the library built from `bind/desktop/`. A standalone command under
`cmd/egst-net/` can reuse the Go core for development and diagnostics. The Flutter app and the
Python engine have their own build and dependency definitions.

## 11. Architecture references

| Reference | What it informs |
| --- | --- |
| Gopeed | Organizes Go commands, desktop bindings, and Flutter under separate directories. Its desktop worker loads the Go shared library over Dart FFI. [Repository](https://github.com/GopeedLab/gopeed) · [Desktop bindings and build](https://github.com/GopeedLab/gopeed/tree/main/bind/desktop) · [Dart FFI worker](https://github.com/GopeedLab/gopeed/blob/main/ui/flutter/lib/core/ffi/libgopeed_worker.dart) |
| Flutter and Go | Document native interop and the Go shared-library build mode. [Dart C interop](https://dart.dev/interop/c-interop) · [Go build modes](https://pkg.go.dev/cmd/go#hdr-Build_modes) |
| Telegraf Execd | Keeps an external processor alive and uses stdin for inputs, stdout for results, and stderr for logs. [Execd processor](https://docs.influxdata.com/telegraf/v1/processor-plugins/execd/) |
| JSON-RPC and MCP stdio | JSON-RPC defines requests, responses, errors, and notifications. MCP provides a reference for newline-delimited framing over stdio. EGST-Net uses that framing with its own EEG methods. [JSON-RPC 2.0](https://www.jsonrpc.org/specification) · [MCP stdio transport](https://modelcontextprotocol.io/specification/2025-06-18/basic/transports#stdio) |
| Weights & Biases | Its Python SDK launches a persistent Go subprocess. It uses framed Protobuf over sockets for its own messages. [Process launcher](https://github.com/wandb/wandb/blob/main/wandb/sdk/lib/service/service_process.py) · [Socket client](https://github.com/wandb/wandb/blob/main/wandb/sdk/lib/service/service_client.py) |
| LocalAI | Separates Go model orchestration from language-specific inference backends. Its Python Transformers backend uses gRPC. [Go model loader](https://github.com/mudler/LocalAI/blob/master/pkg/model/loader.go) · [Python backend](https://github.com/mudler/LocalAI/blob/master/backend/python/transformers/backend.py) |
| Python distribution | PyInstaller and Python Build Standalone are candidates for shipping a private runtime with the scientific dependencies. [PyInstaller operating modes](https://pyinstaller.org/en/stable/operating-mode.html) · [Python Build Standalone](https://github.com/astral-sh/python-build-standalone) |
