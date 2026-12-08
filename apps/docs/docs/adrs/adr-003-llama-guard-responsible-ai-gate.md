---
id: adr-003-llama-guard-responsible-ai-gate
title: "ADR-003: Pre/Post Llama Guard Safety Gate"
sidebar_position: 3
---

# ADR-003: Pre/Post Llama Guard Responsible AI Gate & Audit Cards

## Status
Accepted

## Context
Agentic systems introduce dual-sided risk: untrusted user inputs may contain prompt injections, jailbreaks, or sensitive PII, while synthesized multi-agent outputs may leak secrets, introduce bias, or hallucinate ungrounded guidance.

## Decision
Enforce a two-stage `SafetyGate` (`apps/api/app/safety/llama_guard.py`) around every workflow run:

1. **Pre-Execution Input Gate (`check_input`)**:
   - Detects prompt-injection and guardrail-bypass patterns and short-circuits execution (`status="BLOCKED"`) before specialist agents run.
   - Scans and masks PII (emails, API keys/tokens, SSNs, phone numbers) before inference or persistence.
   - Evaluates the MLCommons `S1`–`S14` hazard taxonomy (plus live Llama Guard API verification when `LLAMAFLOW_MODE=live`).
2. **Post-Execution Output Auditor (`check_output`)**:
   - Re-scans synthesized output for PII and policy hazards, scores bias risk, and computes FAISS lexical/citation `groundedness_score`.
3. **Exportable `RiskAuditCard`**:
   - Persisted with every `WorkflowRun` and downloadable as JSON directly from the Workbench UI.

## Consequences
- Guarantees 100% blocking of adversarial prompt-injection and `S14` shell-abuse benchmark cases before LLM invocation.
- Produces an auditable compliance artifact for every run.
