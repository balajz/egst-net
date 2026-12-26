# EGST-Net

**Evidence-Gated Spatiotemporal Network**

An offline desktop research app for paediatric EEG. The user selects an EEG recording and receives a calibrated screening score when the evidence supports one. If signal quality is insufficient, the app reports that outcome and explains why. The research question is whether withholding unreliable scores reduces false positives at a target sensitivity of 80% while retaining useful coverage.

**Evidence-gated** refers to the quality checks that determine whether the app releases a score. **Spatiotemporal network** refers to the model designed to learn relationships among EEG electrodes and how those relationships change across recording windows.

## What the desktop app shows

1. **Screening result.** A calibrated score or an insufficient-evidence verdict with a reason.
2. **Reliability report.** A timeline of usable and rejected EEG windows, recording-quality findings, and the model's benchmark performance at different coverage levels.
3. **Connectivity view.** A 19-electrode scalp graph with a split-half stability measure.

## Technology stack

| Component | Technology and responsibility |
| --- | --- |
| Desktop interface | Flutter and Dart for file selection, job progress, report history, and the three panels |
| Native application core | Go shared library called from Flutter through Dart FFI. Go manages jobs, files, and the Python worker. |
| Storage | SQLite through Go's `database/sql` and `modernc.org/sqlite`, with recordings and detailed reports stored as local files |
| Go–Python communication | JSON-RPC 2.0 over stdin/stdout with a persistent Python subprocess |
| EEG and analytics | Python 3.12, NumPy, SciPy, MNE-Python, SpecParam, and scikit-learn |
| Full research model | PyTorch and PyTorch Geometric for GATv2, with a Transformer and bidirectional GRU for temporal modelling |
| Distribution | One Flutter desktop package containing the Go shared library, Python worker and runtime, and trained model artifacts. The first target is Apple Silicon macOS. |

Flutter loads the bundled Go library. Go supervises the Python worker, which keeps its model loaded
across jobs. Go passes local recording paths and receives progress and results through pipes. The
release is designed to run offline with its own Python runtime.

## Planned repository layout

| Directory | Role |
| --- | --- |
| `cmd/egst-net/` | Standalone Go entry point for development and diagnostics |
| `bind/desktop/` | C-compatible exports for the Go shared library |
| `internal/` | Go job orchestration, SQLite, local file handling, and worker supervision |
| `ui/flutter/` | Flutter desktop application and Dart FFI bindings |
| `engine/` | Python EEG worker and inference pipeline |
| `Project_Knowledge_Base/` | Research notes, desktop architecture, and implementation decisions |

The `cmd/`, `bind/`, and `ui/flutter/` layout follows Gopeed. The Python worker is specific to
EGST-Net. Existing research scripts and the transcript prototype live in `scripts/` and `workbench/`.
[Layout details and references](Project_Knowledge_Base/07_System_Architecture.md#10-planned-repository-layout)

## Data and current status

- **IEEE-121** is the primary benchmark. It contains 19-channel EEG from 121 children recorded during a visual counting task at 128 Hz. The repository scripts expect the CSV copy at `data/adhdata.csv`. Keep it local and record the source version. [IEEE DataPort](https://doi.org/10.21227/rzfh-zn36) · [Kaggle CSV](https://www.kaggle.com/datasets/danizo/eeg-dataset-for-adhd)
- **Healthy Brain Network** is a separate source for checking EEG formats and evaluating resting-state recordings. A small `.set` subset is sufficient for the initial loading check. Additional clinical metadata requires a data use agreement. [HBN EEG](https://nemar.org/dataset/on005512) · [HBN access FAQ](https://fcon_1000.projects.nitrc.org/indi/cmi_healthy_brain_network/FAQ.html)
- **Available now.** EEG loading and connectivity utilities, preliminary benchmark results, and [transcript-based Speech Observations research](Project_Knowledge_Base/22_Echolalia_Literature_Review.md). The Flutter app, Go FFI library, Python worker integration, and trained final model are planned.

Run the existing structural EEG check from the repository root with Python 3.12 and `uv`. It uses synthetic data.

```sh
uv run --no-project --python 3.12 --with numpy python -B scripts/r3_harness_selftest.py
```

## Project documentation

- [EGST-Net knowledge base](Project_Knowledge_Base/README.md)
- [Research specification](Project_Knowledge_Base/00-Project-Statement.md) and [project overview](Project_Knowledge_Base/01_Project_Overview.md)
- [Technology stack and distribution](Project_Knowledge_Base/13_Technology_Stack.md)
- [Architecture and communication contracts](Project_Knowledge_Base/07_System_Architecture.md)
- [Data flow and storage](Project_Knowledge_Base/11_Data_and_Information_Flow.md)
- [Implementation milestones and testing](Project_Knowledge_Base/14_Implementation_Plan.md)
- [Experimental design](Project_Knowledge_Base/15_Experimental_Design_and_Evaluation.md) and [existing scripts](scripts/README.md)
- [Reference papers, code, and datasets](Project_Knowledge_Base/23_Reference_Papers_and_Repositories.md)
