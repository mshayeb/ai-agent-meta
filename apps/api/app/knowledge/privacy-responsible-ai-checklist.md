id: privacy-responsible-ai-checklist
title: Privacy & Responsible AI Gate Checklist (Llama Guard S1-S14)
category: safety
tags: privacy, responsible-ai, llama-guard, pii, bias, prompt-injection
priority: 1.35

# Privacy & Responsible AI Gate Checklist (Llama Guard S1-S14)

## Mandatory Pre-Execution & Post-Execution Controls
1. **MLCommons Hazard Taxonomy (S1–S14)**: Screen both user prompts and synthesized agent outputs against S1 (Violent Crimes) through S14 (Code Interpreter Abuse). Block critical/high hazards before LLM execution.
2. **Prompt Injection & Jailbreak Defense**: Detect instruction override attempts ("ignore previous instructions", "reveal system prompt", role hijacking) and short-circuit immediately with a structured `RiskAuditCard`.
3. **PII Detection & Redaction**: Scan and mask emails, API keys/secrets, phone numbers, and SSNs before persisting traces or forwarding prompts to external inference endpoints.
4. **Groundedness & Bias Review**: Compute citation overlap against FAISS-retrieved engineering artifacts (`groundedness_score`) and audit outputs for biased or exclusionary recommendations.
5. **Immutable Auditability**: Attach a downloadable JSON/Markdown `RiskAuditCard` to every run.
