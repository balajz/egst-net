# 13 — Technology Stack

The Flutter desktop app loads the Go core as a shared library through Dart FFI. Go starts and supervises a persistent Python EEG worker and communicates with it over stdio. See the [system architecture](07_System_Architecture.md) for job handling and the [Gopeed-style layout](07_System_Architecture.md#10-planned-repository-layout).

## 1. Application and infrastructure

| Layer | Technology | Responsibility |
| --- | --- | --- |
| Desktop UI | Flutter and Dart | Select EEG files, start and cancel jobs, render results and report history |
| Flutter–Go binding | Dart FFI, a C-compatible Go interface, and `go build -buildmode=c-shared` | Submit jobs and retrieve their state and reports |
| Job and file management | Go | Supervise the Python worker, resolve recording paths, manage cancellation and retries, and persist results |
| Local database | SQLite with `database/sql` and `modernc.org/sqlite` | Store recording references, analysis status, model version, timestamps, and report locations |
| Go–Python interface | Go `os/exec` and JSON-RPC 2.0 over stdio | Start and supervise the worker and exchange newline-delimited requests, progress notifications, and results |
| Local files | EEG recordings, UTF-8 JSON reports, versioned model artifacts | Store large inputs and detailed outputs alongside the SQLite database in the app's local data area |

Development tools include the Flutter SDK, Go and the native C toolchain for the shared-library
build, and Python 3.12 with `uv`. Pin the Python dependencies as the engine is assembled. Git tracks
source, documentation, and reproducible configuration. [Flutter desktop](https://docs.flutter.dev/platform-integration/desktop) · [SQLite driver](https://pkg.go.dev/modernc.org/sqlite) · [Architecture references](07_System_Architecture.md#11-architecture-references)

## 2. Python EEG engine and research tools

| Component | Libraries | Responsibility |
| --- | --- | --- |
| Ingestion | Python CSV reader and MNE-Python | Read the IEEE-121 CSV and support `.set`, `.bdf`, `.edf`, and `.fif`. Standardize electrode names, order, sampling metadata, and units. Keep an EEGLAB `.fdt` companion alongside its `.set` file when required. |
| Signal processing and quality | NumPy and SciPy | Compute artifact proxies from the recording, detect bad channels, detrend and filter signals, and segment EEG into windows. |
| Spectral features | SpecParam | Fit the aperiodic exponent and log the fit quality. Pin the package version and fit settings for reproducibility. |
| Connectivity and geometry | NumPy | Reuse the joint Löwdin envelope connectivity, positive-definiteness guard, Fréchet mean, tangent projection, and alignment code. |
| Baseline and evaluation | NumPy and scikit-learn | Fit simple connectivity and artifact-only baselines, run artifact controls, and calculate participant-level metrics with grouped splits. |
| Full research model | PyTorch and PyTorch Geometric | Fuse static spectral and dynamic connectivity features. Use GATv2 for spatial modelling and a Transformer plus bidirectional GRU for temporal modelling. |
| Calibration and abstention | scikit-learn or PyTorch, with project-specific quality rules | Fit calibration and thresholds on development data. Return a screening score or an insufficient-evidence outcome with reasons. |
| Inference worker | Python stdio and JSON-RPC 2.0 | Load the model bundle once and run the same preprocessing and inference pipeline for each analysis request. |

Training and cohort evaluation run as separate Python commands. Their outputs include the model checkpoint, preprocessing configuration, calibration parameters, quality thresholds, model version, and benchmark metrics. The desktop build uses these artifacts for inference and displays the matching evaluation report. A CPU is the reference target for the first desktop release. [MNE file readers](https://mne.tools/stable/auto_tutorials/io/20_reading_eeg_data.html) · [SpecParam](https://specparam-tools.github.io/) · [PyTorch Geometric GATv2](https://pytorch-geometric.readthedocs.io/en/latest/generated/torch_geometric.nn.conv.GATv2Conv.html)

## 3. Desktop distribution

1. Build a Flutter release for Apple Silicon macOS first. Include the Go shared library, a bundled Python worker with its interpreter and dependencies, and a versioned model bundle. Evaluate PyInstaller in one-directory mode and Python Build Standalone for bundling the worker.
2. On launch, Flutter loads the Go library, and Go starts the bundled Python worker. Go waits until the worker has loaded its model before dispatching analysis. Closing the app shuts down the worker.
3. Test the release on a clean target Mac using the app bundle alone. Verify that a local recording produces a report with internet access disabled. Sign and notarize a direct-distribution macOS release. A later Windows release has its own build, dependency bundle, and installer.

The installed app supplies the runtime and loads an existing model. Developers run training separately. [Python bundling](https://pyinstaller.org/en/stable/operating-mode.html) · [Python Build Standalone](https://github.com/astral-sh/python-build-standalone) · [Apple notarization](https://developer.apple.com/documentation/security/notarizing-macos-software-before-distribution)

## 4. What is available today

- The repository contains the CSV loader, MNE reader paths, NumPy connectivity and geometry utilities, and exploratory benchmark scripts. External format coverage still needs to be exercised end to end. [Existing scripts](../scripts/README.md)
- A temporary Go program launched the existing Python analysis on synthetic EEG and decoded its JSON report. This verified a subprocess prototype. The persistent JSON-RPC worker is planned.
- The Flutter desktop workbench, Go FFI binding, SQLite schema, JSON-RPC worker, trained final model, and packaged release are implementation work. The standalone transcript prototype remains a separate research feature. [Implementation plan](14_Implementation_Plan.md)
