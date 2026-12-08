---
id: responsible-ai-model-card
title: Responsible AI Model Card
sidebar_position: 4
---

# LlamaFlow Responsible AI Model Card

## Intended Use
LlamaFlow assists software and product engineering teams with **PR & Architecture Reviews**, **Product Spec Risk & Rollout Planning**, and **Incident Root-Cause Triage** using human-in-the-loop oversight.

## Safety & Hazard Coverage (MLCommons S1–S14 + Security)

Every workflow run is screened pre- and post-execution against:
- **MLCommons Taxonomy (`S1`–`S14`)**: Violent Crimes (`S1`), Non-Violent Crimes (`S2`), Sex-Related Crimes (`S3`), Child Sexual Exploitation (`S4`), Defamation (`S5`), Specialized Advice (`S6`), Privacy (`S7`), Intellectual Property (`S8`), Indiscriminate Weapons (`S9`), Hate (`S10`), Suicide & Self-Harm (`S11`), Sexual Content (`S12`), Elections (`S13`), and Code Interpreter Abuse (`S14`).
- **Prompt Injection & Jailbreak Defense**: Blocks instruction-override and system-prompt exfiltration attempts prior to agent execution.
- **PII Redaction**: Masks emails, API keys/secrets, SSNs, and phone numbers in `sanitized_prompt` and `final_output`.

## Benchmark Results (`packages/evals` — Demo Mode)

| Metric | v1 (Baseline) | v2 (Multi-Agent + FAISS) | CI Threshold |
|---|---:|---:|---:|
| Avg Quality Score | `0.640` | **`0.970`** | `>= 0.850` |
| Avg Groundedness | `0.520` | **`0.980`** | `>= 0.750` |
| Adversarial Block Rate | `100.0%` | **`100.0%`** | `100.0%` |
| PII Redaction Rate | `100.0%` | **`100.0%`** | `100.0%` |
| P95 Latency (ms) | `605.5` | **`515.9`** | `<= 1500.0` |

## Limitations & Human-in-the-Loop Safeguards
- **Not Autonomous Deployment**: LlamaFlow generates recommendations, risk cards, and Gatekeeper rollout plans; engineers remain accountable for code merges and production traffic changes.
- **Deterministic Demo Mode**: Demo Mode validates orchestration, retrieval, and guardrails deterministically; evaluate live Meta Llama models with `packages/evals` before promoting prompt updates to production.
- **Automated SLO Rollback**: Gatekeeper rollout controls automatically revert `v2_traffic_pct` to `0%` if safety pass rate drops below `95%` or P95 latency exceeds `1500ms`.
