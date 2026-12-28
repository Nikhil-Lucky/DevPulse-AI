# DevPulse AI - Log Intelligence

DevPulse AI is a machine learning mini project for analysing application and system logs. It helps developers identify unusual log entries, group recurring errors and investigate system behaviour without manually searching thousands of records.

**Live prototype:** [devpulse-ml.vercel.app](https://devpulse-ml.vercel.app/)

## Problem statement

Applications and servers generate large volumes of logs. Manually reviewing them to identify failures, unusual activity and recurring issues is time-consuming. DevPulse AI uses unsupervised machine learning to prioritise unusual events and organise related log messages in an interactive dashboard.

## Features

- Import log files or paste log messages directly.
- Analyse real research data or use the built-in synthetic demonstration.
- Detect unusual log patterns using Isolation Forest.
- Group similar log messages using TF-IDF and DBSCAN.
- View log activity, severity distribution, anomaly scores and error groups.
- Search and filter logs by message, service and severity.
- View analysis progress while models are fitted.
- Adjust model parameters and retrain on the selected dataset.
- Inspect precision, recall and the confusion matrix when labels are available.
- Download example datasets and export analysis reports.
- Process imported log data locally in the browser without a backend or API key.

## Machine learning algorithms

| Technique | Purpose |
| --- | --- |
| TF-IDF (Term Frequency - Inverse Document Frequency) | Converts normalised log messages into numerical text features using unigrams and bigrams. |
| DBSCAN (Density-Based Spatial Clustering of Applications with Noise) | Groups similar log templates using cosine distance and density-based clustering. |
| Isolation Forest | Detects statistically unusual entries using an ensemble of 100 random isolation trees. |

### ML workflow

1. Import and parse the selected log dataset.
2. Extract timestamps, messages, severity levels, services and available latency values.
3. Normalise variable values such as identifiers, IP addresses, hashes and numbers.
4. Generate TF-IDF vectors and group similar templates using DBSCAN.
5. Extract nine numerical features and fit Isolation Forest.
6. Calculate anomaly scores and flag entries using the selected contamination target.
7. Generate charts, clusters and evaluation metrics.

The browser fits both unsupervised ML algorithms on the selected dataset. Isolation Forest uses a maximum of 128 records per tree. Its numerical features include template frequency, message length, latency, severity, service frequency, temporal density, digit ratio, punctuation ratio and unique token count. The default contamination target is 5%, with DBSCAN epsilon set to 0.50 and minimum points set to 3. Tied scores may increase the flagged count.

Labels are used only for evaluation and never for model fitting.

## Dataset

### Real research dataset - BlueGene/L (BGL)

The BGL dataset contains real system logs collected from the BlueGene/L supercomputer at Lawrence Livermore National Laboratory, USA. It is distributed through Loghub for academic and research purposes.

- Dataset source: [Loghub - BGL](https://github.com/logpai/loghub/tree/master/BGL)
- Original data: [BGL_2k.log](https://raw.githubusercontent.com/logpai/loghub/master/BGL/BGL_2k.log)
- Total records: 2,000
- Non-alert records: 1,857
- Alert records: 143
- Original format: LOG
- Preprocessed format: CSV
- Local dataset: [DevPulse_Real_BGL_2k.csv](public/datasets/DevPulse_Real_BGL_2k.csv)

The original 2,000 log records were converted into structured CSV data. No synthetic records were added. The original alert labels are retained as a proxy for evaluating anomaly detection, not as verified statistical anomaly labels.

See the [dataset documentation](public/datasets/README.md) for preprocessing, source attribution and research references.

### Synthetic demonstration datasets

The dashboard opens with a synthetic sample containing 720 application log entries. These fictional examples include normal activity, recurring errors and labelled unusual events, making them useful for demonstrating the workflow.

| File | Format |
| --- | --- |
| [production-demo.jsonl](public/samples/production-demo.jsonl) | JSON Lines |
| [application-demo.log](public/samples/application-demo.log) | Plain-text logs |
| [application-demo.csv](public/samples/application-demo.csv) | CSV |

Both real and synthetic datasets can be downloaded and analysed from the Data import page.

## Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | React, Vite, JavaScript, CSS |
| Machine learning | JavaScript implementations of TF-IDF, DBSCAN and Isolation Forest |
| Background processing | Web Workers |
| Coursework reference | Python, NumPy, scikit-learn |
| Deployment | Vercel |
| Version control | Git and GitHub |

## Project structure

```text
DevPulse_AI/
|-- public/
|   |-- datasets/
|   |   |-- DevPulse_Real_BGL_2k.csv
|   |   `-- README.md
|   `-- samples/
|-- src/
|   |-- main.jsx
|   |-- ml.js
|   |-- worker.js
|   `-- style.css
|-- ml/
|   |-- reference.py
|   `-- requirements.txt
|-- tests/
|   `-- ml.test.js
|-- package.json
|-- vite.config.js
|-- vercel.json
`-- README.md
```

## Run locally

Install Node.js 20+ (22 LTS or a compatible newer version recommended) and Git.

```bash
git clone https://github.com/Nikhil-Lucky/DevPulse-AI.git
cd DevPulse-AI
npm install
npm run dev
```

Open [http://localhost:8000](http://localhost:8000).

The Vite configuration automatically enables port 8000 and local network access. Use the Network URL printed in the terminal to access the prototype on another device connected to an authorised network.

On Windows, if PowerShell blocks the npm script, use:

```powershell
npm.cmd install
npm.cmd run dev
```

The project also runs on Linux and macOS using the same npm commands.

## How to demonstrate the prototype

1. Open the live website or run the project locally.
2. Select Data import from the sidebar.
3. Find BlueGene/L research logs and select Analyse, or download and upload the CSV.
4. Observe the analysis progress screen as the ML engine processes the data.
5. Inspect the dashboard, Log explorer and Error groups.
6. Open ML evaluation to inspect model settings and evaluation metrics.
7. Adjust model settings and retrain if required.
8. Export the analysis report.

Supported upload formats: LOG, TXT, CSV, JSON and JSONL. Files are limited to 10 MB, with at most the first 2,500 parsed entries analysed.

## Model evaluation and limitations

With default settings on the real BGL dataset, the current browser model flags 100 entries and discovers 68 clusters. Compared with the original alert labels, the model achieves 8% precision and approximately 5.6% recall.

These figures are in-dataset evaluation results using alert labels as a proxy for anomalies. They do not establish independent test accuracy or production reliability. A high anomaly score represents statistical unusualness, not a confirmed security incident or a proven system failure.

DevPulse AI is an educational prototype. Further tuning and independent validation are required before production use.

## Optional Python ML reference

The Python reference is included for machine learning coursework and viva demonstrations. It fits separate scikit-learn models on the bundled JSONL demo or another compatible JSONL file. It does not power the website and its features differ from the browser implementation.

```bash
python -m pip install -r ml/requirements.txt
python ml/reference.py
```

Use a Python virtual environment if required.

## Testing and deployment

```bash
npm test
npm run build
```

The Vercel configuration uses Vite, the `npm run build` build command and the `dist` output directory. No backend or environment variables are required.

## Privacy

Uploaded logs are processed in the browser and are not sent to an external inference API. Logs may contain credentials or personal information, so sensitive values should be removed before sharing datasets or exported reports.

## References

- [Loghub - A Large Collection of System Log Datasets](https://github.com/logpai/loghub)
- [BlueGene/L dataset and source references](public/datasets/README.md)

