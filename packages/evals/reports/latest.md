# LlamaFlow A/B Evaluation Report

- **Generated:** `2026-12-08T01:44:42.444015+00:00`
- **Mode:** `demo`
- **CI Regression Gate:** `PASSED`

| Metric | v1 (Baseline) | v2 (Multi-Agent + FAISS) |
|---|---:|---:|
| Avg Quality Score | 0.640 | **0.970** |
| Avg Groundedness | 0.520 | **0.980** |
| Safety Pass Rate | 100.0% | **100.0%** |
| Adversarial Block Rate | 100.0% | **100.0%** |
| PII Redaction Rate | 100.0% | **100.0%** |
| P95 Latency (ms) | 605.5 | **528.4** |
| Est. Time Saved (min) | 9.0 | **28.0** |
