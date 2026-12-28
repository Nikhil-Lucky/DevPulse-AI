# DevPulse AI — Log Intelligence

A privacy-first web application for analysing application logs using unsupervised machine learning. The React + Vite frontend trains and evaluates models entirely in a browser Web Worker; no API key, remote inference, database, or paid backend is necessary.

## Run locally (Windows / VS Code)

Install Node.js 20+ (22 LTS recommended) if it is not installed, then open this folder in VS Code and run:

```powershell
npm install
npm run dev
```

Open http://localhost:8000. Vite is configured for port 8000 and the local network automatically. It will print a Network URL on a normal Windows computer. Share only on a trusted/authorized college network. Stop the server with Ctrl+C.

## Live demonstration

1. The dashboard initially analyses a **synthetic** dataset of 720 application log records, including explicitly labelled unusual events.
2. Inspect the priority anomalies, severity distribution and activity timeline.
3. Open Log explorer, search for errors, select a severity or service, and open a log entry.
4. Open Error groups and inspect a recurring cluster.
5. Open ML evaluation, adjust contamination, epsilon or minimum points and retrain.
6. Open Data import and download a sample log, CSV or JSONL file. Upload it again, or paste your own logs. Maximum 10 MB and 2,500 analysed entries.
7. Export the JSON analysis or filtered CSV. Log data may include credentials or personal information: redact before sharing an exported report.

No real production data is included. The example log generator created realistic-looking fictional records for demonstrating the software. Model scores refer to statistical unusualness, not confirmed security incidents or production risks.

## Actual ML techniques

- Parse log severity, message, timestamp, service, latency.
- Normalize dynamic values such as identifiers, IPs, hashes and numbers.
- TF-IDF feature extraction (unigrams and bigrams).
- Cosine distance and **DBSCAN** group similar log templates. Repeated templates contribute their count to the neighborhood density.
- **Isolation Forest**, 100 random trees trained on numerical features for each selected dataset: frequency, message length, latency, severity, service count, temporal density, character statistics, and unique token count.
- Anomaly ranking uses path length; the user-selected contamination target approximately controls the flagged share. Ties may result in more flags.
- A provided expected_anomaly column is used only to calculate precision, recall and confusion matrix. Labels never participate in model training. The demo evaluation is in-dataset, synthetic evaluation rather than independent validation.

Main implementation: `src/ml.js` and `src/worker.js`.

## Optional Python coursework reference

The browser uses an original JavaScript implementation of both ML algorithms. A separate Python example uses scikit-learn and runs independently. This is useful for explaining the techniques in the ML lab or viva. It is not a server dependency and does not share exactly the same numerical feature set as the browser implementation.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r ml/requirements.txt
.\.venv\Scripts\python.exe ml/reference.py
```

You can supply a JSONL file with an optional `expected_anomaly` Boolean column.

## Tests and build

```powershell
npm test
npm run build
```

## GitHub and Vercel

Create a **new** repository named DevPulse-AI rather than overwriting WattWatch-AI. Keep it empty (no generated README or gitignore); the project contains both. Use `git config user.name` and `git config user.email` only within this repository.

Push from the project folder, then import the repository in Vercel. Framework preset: **Vite**, build command: `npm run build`, output directory: `dist`. The included vercel.json sets the framework and output directory. Choose a project name such as `devpulseai` if available. Vercel assigns a verified public URL after deployment. No backend or environment variables are required.
On a shared college PC sign out of GitHub, Vercel, browser, VS Code, and remove your own saved Git credentials after verification.
