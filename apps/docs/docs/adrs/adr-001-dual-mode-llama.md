---
id: adr-001-dual-mode-llama
title: "ADR-001: Dual-Mode Meta Llama Provider"
sidebar_position: 1
---

# ADR-001: Dual-Mode Meta Llama Provider

## Status
Accepted

## Context
Open-source AI engineering workbenches often fail during evaluation or CI runs because they require paid API keys, external network access, or local GPU hardware just to execute smoke tests and UI flows. Conversely, mock-only demos cannot be used against real Meta Llama deployments.

## Decision
Implement an abstract `LlamaProvider` interface in `apps/api/app/providers/llama.py` with two first-class implementations selected by `LLAMAFLOW_MODE`:

1. **`DemoLlamaProvider` (`LLAMAFLOW_MODE=demo`, default)**
   - Zero-key, deterministic completions tailored to each workflow (`pr_review`, `spec_rollout`, `incident_triage`), specialist role, and `v1` vs `v2` variant.
   - Generates realistic latency jitter and token accounting so waterfall traces, token meters, and A/B evals run identically in CI and local development.
2. **`OpenAICompatibleLlamaProvider` (`LLAMAFLOW_MODE=live`)**
   - Uses async `httpx` against `/chat/completions`, supporting **Ollama**, **Meta Llama Stack**, **Groq**, and **Together AI** via `LLAMA_BASE_URL`, `LLAMA_API_KEY`, and `LLAMA_MODEL`.

## Consequences
- Any reviewer or GitHub Actions workflow can test the entire stack with zero secrets.
- Switching to live Meta Llama requires changing only `.env` configuration with zero code changes.
