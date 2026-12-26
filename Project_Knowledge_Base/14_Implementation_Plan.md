# 14 — Implementation Plan

## 1. Strategy

Start with the IEEE-121 input, a reproducible baseline, and a recording-quality report. Use that report
to test one desktop path through Dart FFI, Go, SQLite, and the Python JSON-RPC worker. This small
integration can proceed alongside the baseline work. Complete the full report panels and release after
the model and its operating point have been evaluated. [Selected stack](13_Technology_Stack.md)

## 2. Phase Breakdown

### Phase 0 — Foundation

**Deliverables.**

- Canonical montage definition and bidirectional channel mapping.
- Local IEEE-121 CSV and dataset version, plus a pinned Python environment for the research scripts.
- Multi-format ingestion including median imputation and provenance recording.
- Band definitions: delta 0.5–4, theta 4–8, alpha 8–13, beta 13–30, gamma 30–45 Hz.
- Reference bad-channel rule implementation.

**Exit gate.** The initial CSV loader produces a canonical 19×N matrix with provenance. Exercise
additional formats using verified fixtures before claiming support in a release. The bad-channel rule
reproduces the reference thresholds.

### Phase 1a — Geometry and Spectral Stack

**Deliverables.**

- Joint Löwdin orthogonalisation.
- Hilbert envelope correlation.
- SPD guard with integrity statistics.
- Fréchet mean and tangent projection.
- Alignment arms (none / Euclidean / Riemannian / band-limited Riemannian).
- SpecParam fit with R² acceptance.

**Exit gate.** Connectivity matrices are positive semi-definite by construction; the guard records zero
silent violations; alignment arms execute on real cohort data; the spectral fit produces exponent arrays
with recorded acceptance.

### Phase 1b — Baselines and Evaluation Harness

**Deliverables.**

- Reference-baseline reproduction under subject-disjoint protocol.
- Artifact-only baseline and an artifact-controlled connectivity baseline on identical participant splits.
- Alignment ablation.
- Evaluation harness: nested group k-fold, leave-one-subject-out, permutation null, participant-level
  aggregation, risk–coverage computation.

**Exit gate.** A benchmark run reports the baseline and artifact controls on shared subject-disjoint
folds. Fit the operating threshold inside the development folds and report performance on outer test
participants. Save specificity at the target sensitivity and positive predictive value at 5% and 10%
assumed prevalence. When testing abstention, report performance among scored participants together
with overall coverage and how many participants in each group received a score.

### First desktop integration

Use a single known recording and the same Python quality code used in research. Flutter selects the
file and submits it through Dart FFI. Go creates the SQLite job and sends a JSON-RPC request over
stdio. Python reads the recording and returns a real quality report.
Go persists the finished report and Flutter displays the quality timeline. Verify that an invalid file,
a worker error, and a completed abstention appear as distinct outcomes. This milestone exercises the
desktop boundary while the final model is being trained.

### Phase 1c — Learning Components

**Deliverables.**

- Dual-path fusion layer.
- Five-lobe GATv2 spatial encoder.
- Parallel Transformer + BiGRU temporal encoder.
- Calibration layer and evidence gate.
- Five-rung ablation ladder from joint Löwdin connectivity through spectral priors, dual-path fusion,
  five-lobe GATv2, and the AQI gate.

**Exit gate.** Models train under the fixed protocol and calibration is fitted within development
folds. Report H1–H5 and the risk–coverage curve from the ablation runs. Export a versioned bundle with
the checkpoint, preprocessing configuration, calibration, thresholds, and matching benchmark report.

### Phase 1d — Product Layer

**Deliverables.**

- Gopeed-style directory layout, a Go shared library with Dart FFI bindings, a versioned JSON-RPC
  worker contract over stdio, SQLite history, and local report storage.
- Flutter desktop workbench with screening, reliability, and topology panels.
- Risk–coverage rendering; per-group attrition table; window timeline; reproducibility badge;
  connectivity-integrity line.
- Split-half stability metric on Panel 3.
- Apple Silicon macOS package containing the Flutter app, Go shared library, Python worker and runtime, and
  model bundle.

**Exit gate.** On a clean target Mac, the app loads the Go library, starts the worker, and completes a local IEEE-121
recording workflow with internet access disabled. Exercise the `.set` path with a small HBN subset,
including a companion `.fdt` when required. Verify the three panels render the recording report and
version-matched cohort metrics. Sign and notarize the package before direct distribution.

### Phase 2 — External Generalisation Arm

**Deliverables.**

- External-cohort ingestion and artefact-control replication.
- Bifactor dimension decoding with an equivalence bound and a power calculation.
- Dual-cohort risk–coverage reporting.

**Exit gate.** Either a positive generalisation result or a reported negative result with the stated
power; in both cases the graded claim remains anchored on the primary cohort.

## 3. Testing Strategy

| Level | Test type | Criterion |
|---|---|---|
| Unit — connectivity | Definiteness property test | All constructed matrices positive semi-definite |
| Unit — guard | Correction accounting | Recorded corrections equal applied corrections |
| Unit — geometry | Round-trip test | Log then exp returns the original matrix within tolerance |
| Unit — spectral | Synthetic recovery | Known exponent recovered from synthetic spectra |
| Unit — ingestion | Format equivalence | Same recording in two formats yields identical canonical matrix |
| Integration — pipeline | End-to-end determinism | Same seed and input yield the same analytical values and verdict after excluding run IDs and timestamps |
| Integration — desktop | Job lifecycle and report retrieval | Go persists the result before reporting completion. Errors, cancellation, and abstention display correctly. |
| Release — desktop | Clean-system smoke test | The packaged app loads its Go library, starts and stops the Python worker, and processes a supported recording offline. |
| Statistical — evaluation | Null calibration | Permutation null centred at 0.5 |
| Protocol — leakage | Group disjointness assertion | A participant's recordings and windows stay together in each train/test split. |

## 4. Validation Methodology

1. **Structural validation** on synthetic signals with known properties (definiteness, exponent recovery,
   alignment behaviour).
2. **Cohort validation** on the benchmark dataset under subject-disjoint partitioning.
3. **Confound validation** via artifact-only and artifact-controlled models on identical folds.
4. **Generalisation validation** on the external cohort.

## 5. Risk-Managed Sequencing Rules

1. Keep the first desktop integration focused on one real quality report. Complete the three-panel UI
   after the baseline and model evaluation deliverables.
2. Use the HBN mini-set for format testing. Start external-cohort evaluation after the primary cohort
   results are stable under repeated partitioning.
3. Evaluate the five specified model rungs and publish a result record for each completed phase.

## 6. Reproducibility Requirements

- All seeds recorded.
- Configuration files hashed into every result.
- Model checkpoints hashed.
- Environment lock file maintained.
- Every reported number traceable to a result file.
