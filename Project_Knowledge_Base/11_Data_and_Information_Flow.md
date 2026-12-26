# 11 — Data and Information Flow

## 1. Data Sources

### 1.1 Primary Cohort (Benchmark)

| Attribute | Value |
|---|---|
| Name | IEEE DataPort ADHD-Child cohort (Nasrabadi et al., 2020; DOI 10.21227/rzfh-zn36) |
| Composition | 121 children (61 ADHD, 60 control) |
| Channels | 19, standard 10–20 |
| Sampling rate | 128 Hz |
| Paradigm | Structured visual counting task |
| Format | CSV (single file, one row per sample, label and subject ID per row) |
| Known structure | Per-child duration 62–338 s; ADHD recordings longer on average than control (≈154.6 s vs ≈124.9 s) |
| Access | [IEEE DataPort original](https://doi.org/10.21227/rzfh-zn36) and [Kaggle CSV copy](https://www.kaggle.com/datasets/danizo/eeg-dataset-for-adhd) |

Place the benchmark CSV at `data/adhdata.csv` for the existing research scripts. Record the dataset
version and verify that the file contains participant IDs, class labels, and the 19 EEG channels.
Keep the raw data in local storage outside version control. The benchmark CSV contains multiple
participants. An analysis job in the desktop app covers one recording.

### 1.2 External Cohort (Generalisation Arm)

| Attribute | Value |
|---|---|
| Name | Healthy Brain Network EEG (HBN-EEG) |
| Composition | Public BIDS releases, several thousand subject-records |
| Channels | High-density; downloadable mini-sets at 100 Hz |
| Format | `.set` (EEGLAB), frequently > 2 GB per file |
| Access | [Public EEG via NEMAR](https://nemar.org/dataset/on005512) and [separate agreement for detailed clinical metadata](https://fcon_1000.projects.nitrc.org/indi/cmi_healthy_brain_network/FAQ.html) |
| Default targets | Public bifactor psychopathology dimensions (attention, externalizing, internalizing, p-factor) and an active task contrast |
| Conditional targets | Clinical diagnostic labels, only if the data usage agreement is granted and per-task n supports it |

## 2. Input Formats and Acquisition

| Format | Reader | Notes |
|---|---|---|
| `.csv` | Native text/CSV reader | One column per channel plus label and subject ID |
| `.set` | MNE-Python EEGLAB reader | HBN recordings may be large. Keep a referenced `.fdt` file beside its `.set` file. |
| `.bdf` | Biosemi reader in an EEG framework | Binary, 24-bit |
| `.edf` | European Data Format reader | Standard clinical export |
| `.fif` | FIF reader | Intermediate/cached format |

Channel naming is resolved through a bidirectional mapping:

- Modern 10–20: `Fp1 Fp2 F3 F4 C3 C4 P3 P4 O1 O2 F7 F8 T7 T8 P7 P8 Fz Cz Pz`
- Legacy 10–20: `T3→T7`, `T4→T8`, `T5→P7`, `T6→P8`
- 128-channel net: `E11→Fz`, `E45→T7`, `E129→Cz`, `E22→Fp1`, and equivalents

## 3. Preprocessing Chain

```
Raw recording
  → schema validation
  → channel canonicalisation (19 channels, fixed order)
  → median imputation for missing channels
  → trend removal / detrend
  → reference bad-channel rule (MAD z>5, max |r|<0.40, R²<0.75, variance<1e-10)
  → segmentation: 4 s windows → 10-window sequences
  → band-pass: delta 0.5-4 | theta 4-8 | alpha 8-13 | beta 13-30 | gamma 30-45 Hz
  → SpecParam fit 1-40 Hz, accept R²>=0.85
  → per-window exponent χ and offset A
```

## 4. Internal Representations

| Stage | Representation | Shape |
|---|---|---|
| Canonical signal | Channel × sample matrix | 19 × N |
| Window | Channel × window matrix | 19 × 512 (4 s at 128 Hz) |
| Sequence | Window × channel × window | 10 × 19 × 512 |
| Spectral | Exponent/offset per channel-window | 19 per window |
| Connectivity | Symmetric matrix | 19 × 19 |
| Tangent | Vectorised upper triangle | 19·20/2 = 190 (per band) |
| Fused node features | Node × feature | 19 × d |
| Embedding | Participant vector | 1 × e |

## 5. Data Movement and Storage

1. **Recording.** Go registers the selected recording and resolves its local file location for the
   Python worker via JSON-RPC over stdio. Python reads the file directly into a canonical in-memory
   EEG matrix.
2. **Processing.** Python extracts per-window quality, spectral, and connectivity features. Offline
   experiments may cache derived features in an NPZ archive keyed to the generating configuration.
3. **Analysis report.** Python returns the verdict, score when available, reason codes, the window
   timeline, connectivity integrity, scalp graph, and model provenance in the structured JSON-RPC result.
   Progress notifications carry the job ID.
4. **Storage.** Go writes the detailed report to local JSON and records its location in SQLite. The
   first schema has `recordings` for the input location and format, and `analysis_runs` for the recording
   reference, status, timestamps, model version, and report location. Raw recordings stay in files.
5. **Presentation.** Flutter reads the report from Go through Dart FFI. It also displays version-matched cohort metrics
   from the separate evaluation artifact. Go can return these once the corresponding model is available.

## 6. Output Generation

```
Result record
├── Panel 1: index, operating point, PPV@5%, PPV@10%, evidential state, plain-language summary
├── Panel 2: risk–coverage curve, per-group attrition table, window timeline,
│            reproducibility badge, connectivity-integrity line
└── Panel 3: 19-node graph coloured by exponent, pruned by learned gate, split-half stability
```

## 7. Data Flow Diagram

See `diagrams/data_flow.mmd`.

```mermaid
flowchart LR
    subgraph Sources
        CSV["IEEE-121 .csv"]
        SET["HBN .set"]
        BDF["EDF/BDF/FIF"]
    end
    CSV --> ING["Canonicalise<br/>19 channels"]
    SET --> ING
    BDF --> ING
    ING --> RAW["Raw canonical matrix<br/>19 x N"]
    RAW --> AQI["AQI + quality vector"]
    RAW --> PRE["Detrend + bad-channel"]
    PRE --> WIN["4 s windows<br/>10-window sequences"]
    WIN --> BANDS["Band-pass<br/>delta..gamma"]
    BANDS --> SPEC["SpecParam<br/>chi, offset, R2"]
    BANDS --> LOD["Joint Löwdin"]
    LOD --> ENV["Envelope + corr"]
    ENV --> SPD["SPD guard"]
    SPD --> GEO["Fréchet + tangent"]
    SPEC --> REP["Dual-path features"]
    GEO --> REP
    REP --> ENC["GATv2 + temporal"]
    ENC --> CAL["Calibration"]
    AQI --> GATE["Evidence gate"]
    CAL --> GATE
    GATE --> REC["Result record"]
    SPD --> REC
    AQI --> REC
    REC --> P1["Panel 1"]
    REC --> P2["Panel 2"]
    ENC --> P3["Panel 3"]
```

## 8. Integrity Requirements

- Every connectivity matrix is recorded with its raw minimum eigenvalue and correction magnitude.
- Every excluded window is recorded with the reason and the participant's group membership.
- Every result record carries a reproducibility ledger (pipeline version, config hash, checkpoint hash,
  seed).
- No test-fold statistic may enter the calibration path.
