# Loghub BGL: real research dataset

**Source**: https://github.com/logpai/loghub/tree/master/BGL
**Original file**: https://raw.githubusercontent.com/logpai/loghub/master/BGL/BGL_2k.log

This 2,000-row sample was collected on the BlueGene/L supercomputer at Lawrence Livermore National Laboratory.
The original dataset is available freely for research or academic work. Preserve the original Loghub URL and the citations below in any academic distribution; see the original repository for usage terms.

The CSV converts the original Unix timestamps to ISO-8601 UTC, moves the original component and message into named fields, and retains each source line and alert category. The expected_anomaly field marks whether the original alert category differs from "-". It is an alert-label proxy, not proof that every alert represents a statistical anomaly. There are 143 original alert labels and 1,857 non-alert records. No artificial records were added.

References:
- Adam J. Oliner and Jon Stearley. What Supercomputers Say: A Study of Five System Logs. DSN, 2007.
- Jieming Zhu, Shilin He, Pinjia He, Jinyang Liu and Michael R. Lyu. Loghub: A Large Collection of System Log Datasets for AI-driven Log Analytics. ISSRE, 2023.

Current DevPulse model at its 5% default contamination target: 100 flags, 8 true positives, 92 false positives, 135 false negatives and 1,765 true negatives compared with source alert labels; precision 8%, recall approximately 5.6%. These are in-dataset, unsupervised screening results, not independent validation. Do not present them as a reliable production alert classifier.
