id: runbook-agent-guardrail-regression
title: Runbook: Multi-Agent Guardrail or Groundedness Regression
category: runbook
tags: incident, guardrail, llama-guard, hallucination, rollback, evals
priority: 1.2

# Runbook: Multi-Agent Guardrail or Groundedness Regression

## Symptoms
- Safety pass rate drops below `95%` or output groundedness falls below `0.70`.
- Increased PII redactions or ungrounded citations in synthesized responses.

## Immediate Mitigation
1. **Trigger Automated Rollback**: Run `triggerRollbackCheck` to revert `v2` rollout allocation to `0%` and route traffic to baseline `v1`.
2. **Inspect Audit Cards**: Filter recent `BLOCKED` or low-groundedness runs by `workflow_id` and review triggered MLCommons S1–S14 codes.
3. **Re-Verify Eval Regression Gate**: Execute `uv run python -m evals.run` against adversarial cases before re-enabling canary traffic.
