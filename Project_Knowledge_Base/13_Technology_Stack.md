# 13 — Technology Stack

The selected product architecture is a Flutter desktop application backed by a local Go server and a Python EEG service. The user opens one app. Flutter and Go start and supervise the bundled helpers. The [system architecture](07_System_Architecture.md) defines service boundaries, job handling, and results.

## 1. Application and infrastructure

| Layer | Technology | Responsibility |
| --- | --- | --- |
| Desktop UI | Flutter and Dart | Select EEG files, start and cancel jobs, render results and report history |
| Local HTTP API | Go `net/http` | Accept commands from Flutter and return JSON for progress and reports |
| Job and file management | Go | Supervise the Python service, resolve recording paths, manage cancellation and retries, and persist results |
| Local database | SQLite with `database/sql` and `modernc.org/sqlite` | Store recording references, analysis status, model version, timestamps, and report locations |
| Go–Python API | gRPC, Protocol Buffers, `grpc-go`, and Python `grpcio` | Generate both language bindings from one contract and run analysis calls over loopback |
| Local files | EEG recordings, UTF-8 JSON reports, versioned model artifacts | Store large inputs and detailed outputs alongside the SQLite database in the app's local data area |

Development tools include the Flutter SDK, Go modules, Python 3.12 with `uv`, `protoc`, `protoc-gen-go`, `protoc-gen-go-grpc`, and `grpcio-tools`. Pin the Python dependencies as the engine is assembled. Git tracks source, documentation, and reproducible configuration. [Flutter desktop](https://docs.flutter.dev/platform-integration/desktop) · [SQLite driver](https://pkg.go.dev/modernc.org/sqlite) · [Go gRPC](https://grpc.io/docs/languages/go/quickstart/) · [Python gRPC](https://grpc.io/docs/languages/python/quickstart/)

Gopeed is a reference for combining a Flutter interface with a Go engine through native bindings.
This workbench uses a separate Go helper so it can supervise the Python analysis service, and gRPC
gives both helpers a shared typed interface while the Python worker keeps the model loaded across
jobs. [Gopeed desktop bindings](https://github.com/GopeedLab/gopeed/blob/main/ui/flutter/pubspec.yaml)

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
| Inference service | `grpcio` and generated Protocol Buffers bindings | Load the model bundle once and run the same preprocessing and inference pipeline for each analysis request. |

Training and cohort evaluation run as separate Python commands. Their outputs include the model checkpoint, preprocessing configuration, calibration parameters, quality thresholds, model version, and benchmark metrics. The desktop build uses these artifacts for inference and displays the matching evaluation report. A CPU is the reference target for the first desktop release. [MNE file readers](https://mne.tools/stable/auto_tutorials/io/20_reading_eeg_data.html) · [SpecParam](https://specparam-tools.github.io/) · [PyTorch Geometric GATv2](https://pytorch-geometric.readthedocs.io/en/latest/generated/torch_geometric.nn.conv.GATv2Conv.html)

## 3. Desktop distribution

1. Build a Flutter release for Apple Silicon macOS first. Include the Go executable, a bundled Python worker with its interpreter and dependencies, and a versioned model bundle. PyInstaller in one-directory mode is the packaging approach to validate for the Python worker.
2. On launch, Flutter starts the Go helper, and Go starts the Python service. Go waits until the worker has loaded its model before accepting jobs. Closing the app shuts down the helpers.
3. Test the release on a clean target Mac using the app bundle alone. Verify that a local recording produces a report with internet access disabled. Sign and notarize a direct-distribution macOS release. A later Windows release has its own build, dependency bundle, and installer.

The installed app supplies the runtime and loads an existing model. Developers run training separately. [Python bundling](https://pyinstaller.org/en/stable/operating-mode.html) · [Apple notarization](https://developer.apple.com/documentation/security/notarizing-macos-software-before-distribution)

## 4. What is available today

- The repository contains the CSV loader, MNE reader paths, NumPy connectivity and geometry utilities, and exploratory benchmark scripts. External format coverage still needs to be exercised end to end. [Existing scripts](../scripts/README.md)
- A temporary Go program launched the existing Python analysis on synthetic EEG and decoded its JSON report. This verified a subprocess prototype. The selected desktop integration uses gRPC, which is still to be built.
- The Flutter desktop workbench, Go API, SQLite schema, gRPC service, trained final model, and packaged release are implementation work. The standalone transcript prototype remains a separate research feature. [Implementation plan](14_Implementation_Plan.md)
