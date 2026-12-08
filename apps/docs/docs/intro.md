---
id: intro
title: Architecture Overview
slug: /
sidebar_position: 1
---

# LlamaFlow Architecture Overview

**LlamaFlow** is an open-source **Responsible AI Agent Orchestration, Context Engineering, and Staged Rollout Impact Studio** built end-to-end on the Meta Open-Source Stack.

## Meta Open-Source Stack

| Layer | Meta Technology | Responsibility in LlamaFlow |
|---|---|---|
| **UI Framework** | **React 19** | Concurrent workbench UI, streaming trace waterfall, and Impact & Rollout Lab |
| **Styling System** | **StyleX** | Zero-runtime atomic CSS-in-JS design tokens (`tokens.stylex.ts`) with light/dark parity |
| **Prompt Composer** | **Lexical** | Extensible rich-text editor with `@context` FAISS pills and `/workflow` selectors |
| **API Layer** | **GraphQL** (Strawberry) | Typed schema, Relay-style cursor pagination, mutations, and `evalReport` benchmarks |
| **Vector Search / RAG** | **FAISS** (`faiss-cpu`) | Local `IndexFlatIP` semantic retrieval over ADRs, checklists, and incident runbooks |
| **LLM & Guardrails** | **Meta Llama & Llama Guard** | Dual-mode inference (`Demo` / `Live`) and `S1`–`S14` hazard, injection & PII gates |
| **Testing** | **Jest** & **pytest** | Unit, integration, SSE streaming, and CI eval regression gates |
| **Documentation** | **Docusaurus** | Architecture documentation, ADRs, Responsible AI Model Card, and setup guides |

## System Architecture

```mermaid
flowchart LR
    UI["Frontend Workbench<br/>React 19 + StyleX + Lexical"] -->|GraphQL + SSE| API["FastAPI + Strawberry GraphQL<br/>apps/api/app/main.py"]
    API --> ORCH["Multi-Agent DAG Orchestrator<br/>v1 Baseline vs v2 Parallel DAG"]
    ORCH --> RAG["FAISS IndexFlatIP + TokenBudgeter"]
    ORCH --> GUARD["Llama Guard Gate<br/>S1-S14, Injection, PII, Bias"]
    ORCH --> LLM["Dual-Mode Meta Llama<br/>Demo / Ollama / Llama Stack"]
    ORCH --> DB["SQLite Store<br/>Relay Runs, Telemetry & Rollouts"]
```

## Multi-Agent DAG & Responsible AI Gate (`v2`)

```mermaid
flowchart TD
    IN["Prompt + @context Mentions"] --> RAG["1. FAISS Retrieval & Token Budgeter"]
    RAG --> IG["2. Input Llama Guard Gate"]
    IG -->|Blocked| BLK["Short-Circuit: BLOCKED + RiskAuditCard"]
    IG -->|Passed| P1["3a. Specialist 1"]
    IG -->|Passed| P2["3b. Specialist 2"]
    IG -->|Passed| P3["3c. Specialist 3"]
    P1 --> SYN["4. Executive Synthesizer"]
    P2 --> SYN
    P3 --> SYN
    SYN --> OG["5. Output Responsible AI Auditor"]
    OG --> OUT["Completed WorkflowRun + RiskAuditCard"]
```

## Gatekeeper-Style Staged Rollout Flow

```mermaid
flowchart LR
    T["Canary Traffic<br/>0% -> 10% -> 50% -> 100%"] --> M["Telemetry<br/>Safety Pass Rate & P95 Latency"]
    M --> C{"Safety >= 95% AND<br/>P95 <= 1500ms?"}
    C -->|Yes| OK["ACTIVE: Safe to Progress"]
    C -->|No| RB["ROLLED_BACK: v2_traffic_pct = 0%"]
```

## Core API Endpoints

- `GET /health` — Service status, active inference mode (`demo` / `live`), model name, and indexed FAISS document count.
- `POST /graphql` — Strawberry GraphQL endpoint exposing `workflows`, `knowledgeDocs`, `workflowRuns` (Relay cursor connection), `rolloutStates`, `telemetrySummary`, `evalReport`, `createWorkflowRun`, `updateRolloutAllocation`, and `triggerRollbackCheck`.
- `POST /api/runs/stream` — Streams real-time `span` events and final `completed` `WorkflowRun` payload over Server-Sent Events (SSE).

## Verified Results

- **A/B Eval CI Gate (`packages/evals`)**: `v2` achieves **`0.970` quality** (vs `0.640` `v1`), **`0.980` groundedness** (vs `0.520`), **`100%` adversarial blocking & PII redaction**, and **`515.9ms` P95 latency**.
- **Test & Build Suites**: `pytest` (`21/21`), `Jest` (`5/5` suites), live `uvicorn` E2E smoke test, `apps/web` build, and `apps/docs` build all pass. See [Benchmark & Verification Results](/verification-results).
