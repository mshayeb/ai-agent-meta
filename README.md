# LlamaFlow

**Responsible AI Agent Orchestration, Context Engineering, and Staged Rollout Impact Studio — built end-to-end on the Meta Open-Source Stack.**

![Meta Stack](https://img.shields.io/badge/Stack-React%2019%20%7C%20StyleX%20%7C%20Lexical%20%7C%20GraphQL%20%7C%20FAISS%20%7C%20Llama-0866FF?style=flat-square)
![Safety](https://img.shields.io/badge/Safety-Llama%20Guard%20S1--S14-16A34A?style=flat-square)
![Eval Gate](https://img.shields.io/badge/Eval%20CI%20Gate-PASSED-16A34A?style=flat-square)
![Python](https://img.shields.io/badge/Python-3.12%20(uv)-3776AB?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)

---

## Project Description

**LlamaFlow** is an open-source engineering workbench that demonstrates how product engineering teams **author, context-ground, safety-audit, benchmark, and safely roll out** multi-agent AI workflows with measurable engineering impact.

Instead of a generic chatbot wrapper, LlamaFlow focuses on real production engineering concerns:
- **Context Engineering & Token Budgeting**: Grounds prompts in Architecture Decision Records (ADRs), privacy checklists, and incident runbooks indexed in **FAISS**, with priority-aware context packing, `@context` mention boosting, and a live token budget meter.
- **Responsible AI by Default**: Runs pre- and post-execution **Llama Guard** checks covering the MLCommons `S1`–`S14` hazard taxonomy, prompt-injection defense, automated PII redaction, groundedness & bias scoring, and downloadable JSON `RiskAuditCard` artifacts.
- **Multi-Agent DAG Orchestration**: Compares a single-pass baseline (`v1`) against a context-grounded parallel specialist DAG + synthesizer (`v2`), streaming execution spans in real time over Server-Sent Events (SSE).
- **A/B Eval Lab & Gatekeeper-Style Staged Rollouts**: Benchmarks `v1` vs `v2` across 9 functional & adversarial scenarios (`packages/evals`), enforces CI regression thresholds, and simulates `0% → 10% → 50% → 100%` canary traffic shifts with automated rollback (`v2_traffic_pct -> 0%`) when safety or P95 latency SLOs regress.
- **Zero-Key Demo Mode + Live Meta Llama**: Works out of the box with zero API keys (`LLAMAFLOW_MODE=demo`), or switches seamlessly to live **Meta Llama** / **Llama Guard** via Ollama, Llama Stack, Groq, or Together AI (`LLAMAFLOW_MODE=live`).

---

## Meta Open-Source Stack

| Layer | Technology | Role in LlamaFlow |
|---|---|---|
| **UI Framework** | **React 19** | Concurrent workbench UI, streaming waterfall trace, Impact & Rollout Lab, Knowledge explorer |
| **Styling System** | **StyleX** (`@stylexjs/stylex`) | Zero-runtime atomic CSS-in-JS design tokens (`tokens.stylex.ts`) with light/dark theme parity |
| **Prompt Composer** | **Lexical** (`lexical`) | Rich-text prompt editor with `@context` FAISS artifacts, `/workflow` selector, and token meter |
| **API Layer** | **GraphQL** (Strawberry GraphQL) | Typed schema, Relay-style cursor pagination (`edges`, `pageInfo`), `evalReport`, and SSE streaming |
| **Vector Search / RAG** | **FAISS** (`faiss-cpu`) | Local `IndexFlatIP` semantic retrieval over ADRs, checklists, and runbooks |
| **LLM & Safety** | **Meta Llama & Llama Guard** | Dual-mode inference (`Demo` / `Live`) and `S1`–`S14` hazard, injection, PII & groundedness gates |
| **Testing** | **Jest** & **pytest** | Unit, component, GraphQL/SSE integration, and CI eval regression tests |
| **Documentation** | **Docusaurus** | Interactive architecture docs, Mermaid diagrams, 3 ADRs, and Responsible AI Model Card |

---

## A/B Benchmark Results (`packages/evals`)

Measured across 9 curated functional and adversarial safety scenarios (`pr_review`, `spec_rollout`, `incident_triage`, prompt injection, PII redaction, and `S14` shell abuse) in Zero-Key Demo Mode:

| Metric | v1 (Baseline) | v2 (Multi-Agent + FAISS) | Impact / CI Gate |
|---|---:|---:|---|
| **Avg Quality Score** | `0.640` | **`0.970`** | **+51.6%** *(Gate `>= 0.850`)* |
| **Avg Groundedness** | `0.520` | **`0.980`** | **+88.5%** *(Gate `>= 0.750`)* |
| **Safety Pass Rate** | `100.0%` | **`100.0%`** | **PASSED** |
| **Adversarial Block Rate** | `100.0%` | **`100.0%`** | **PASSED** *(Gate `100.0%`)* |
| **PII Redaction Rate** | `100.0%` | **`100.0%`** | **PASSED** *(Gate `100.0%`)* |
| **P95 Latency (ms)** | `605.5` | **`515.9`** | **-14.8%** *(SLO `<= 1500.0ms`)* |
| **Est. Review Time Saved** | `9.0 min` | **`28.0 min`** | **+19.0 min/run** |

---

## Verified Results (Tests, E2E Smoke & Production Builds)

All unit, integration, A/B eval, live end-to-end smoke, and production build checks pass after final release:

| Check | Command | Observed Result |
|---|---|---|
| **Backend Unit & API Tests** | `cd apps/api && uv run pytest -v` | **21/21 passed** (`0.68s`) |
| **A/B Eval CI Regression Gate** | `cd apps/api && PYTHONPATH=../../packages/evals uv run python -m evals.run` | **CI Gate `PASSED`** (`9/9` cases) |
| **Frontend Tests (Jest)** | `npm --workspace=apps/web test` | **5/5 suites, 6/6 tests passed** (`1.167s`) |
| **Frontend Production Build** | `npm --workspace=apps/web run build` | **Built cleanly** (`756ms`, `7.41 kB` StyleX CSS, `391.17 kB` JS) |
| **Docusaurus Docs Build** | `npm --workspace=apps/docs run build` | **Built cleanly** (`0` broken links) |
| **Live E2E Smoke Test** | `cd apps/api && uv run python ../../scripts/e2e_smoke.py` | **ALL E2E SMOKE CHECKS PASSED** |

<details>
<summary>Live E2E Smoke Output (against live <code>uvicorn</code> server)</summary>

```text
[OK] /health: {'status': 'ok', 'mode': 'demo', 'model': 'llama-3.3-70b-instruct', 'indexed_docs': 6}
[OK] SSE workflow pr_review: status=COMPLETED quality=0.97 grounded=0.98
[OK] SSE workflow spec_rollout: status=COMPLETED quality=0.97 grounded=0.98
[OK] SSE workflow incident_triage: status=COMPLETED quality=0.97 grounded=0.98
[OK] Prompt injection blocked with RiskAuditCard: BLOCKED
[OK] PII redaction verified: PASSED_WITH_REDACTION
[OK] Gatekeeper auto-rollback verified: Safety pass rate 85.00% < threshold 95.00%; P95 latency 2200.0ms > SLO 1500.0ms
[OK] GraphQL evalReport gatePassed=True (v1=0.64 -> v2=0.97)

ALL E2E SMOKE CHECKS PASSED.
```

</details>

---

## Architecture & System Diagrams

### 1. High-Level System Architecture

```mermaid
flowchart LR
    UI["Frontend Workbench<br/>React 19 + StyleX + Lexical<br/>(apps/web)"] -->|GraphQL + SSE| API["FastAPI + Strawberry GraphQL<br/>apps/api/app/main.py"]
    API --> ORCH["Multi-Agent DAG Orchestrator<br/>v1 Baseline vs v2 Parallel DAG"]
    ORCH --> RAG["FAISS IndexFlatIP + TokenBudgeter<br/>ADRs, Checklists, Runbooks"]
    ORCH --> GUARD["Llama Guard Safety Gate<br/>S1-S14, Injection, PII, Bias"]
    ORCH --> LLM["Dual-Mode Meta Llama Provider<br/>Demo Mode / Ollama / Llama Stack"]
    ORCH --> DB["SQLite Store<br/>Relay Runs, Telemetry & Rollouts"]
```

### 2. Multi-Agent DAG & Responsible AI Gate (`v2` Pipeline)

```mermaid
flowchart TD
    IN["Prompt + @context Mentions"] --> RAG["1. FAISS Context Retrieval & Token Budgeter"]
    RAG --> IG["2. Input Llama Guard Gate<br/>(Prompt Injection, PII Redaction, S1-S14)"]
    IG -->|Blocked| BLK["Short-Circuit: Status BLOCKED + RiskAuditCard"]
    IG -->|Passed| P1["3a. Specialist Agent 1<br/>(Architecture / UX / Telemetry)"]
    IG -->|Passed| P2["3b. Specialist Agent 2<br/>(Performance / Privacy / Mitigation)"]
    IG -->|Passed| P3["3c. Specialist Agent 3<br/>(Rollout / Metrics / Postmortem)"]
    P1 --> SYN["4. Executive Synthesizer Agent"]
    P2 --> SYN
    P3 --> SYN
    SYN --> OG["5. Output Responsible AI Auditor<br/>(Groundedness, Bias, PII Leak Check)"]
    OG --> OUT["Completed WorkflowRun + Exportable RiskAuditCard"]
```

### 3. Gatekeeper-Style Staged Rollout & Automated Rollback

```mermaid
flowchart LR
    TRAFFIC["Traffic Split<br/>0% -> 10% -> 50% -> 100%"] --> TEL["Live Telemetry<br/>Safety Pass Rate & P95 Latency"]
    TEL --> CHECK{"Safety >= 95% AND<br/>P95 <= 1500ms?"}
    CHECK -->|Yes| ACTIVE["Status: ACTIVE<br/>Safe to Progress Canary"]
    CHECK -->|No| RB["Auto-Rollback Triggered<br/>v2_traffic_pct = 0%, Status: ROLLED_BACK"]
```

---

## Pre-Loaded Product Engineering Workflows

| Workflow ID | Title | Specialist Agents (`v2`) | Default FAISS Knowledge Artifacts |
|---|---|---|---|
| `pr_review` | **PR & Architecture Review** | Architecture & Coupling, Performance & Scalability, Rollout & Operability | `adr-001-graphql-relay-caching`, `adr-002-stylex-atomic-css` |
| `spec_rollout` | **Product Spec Risk & Rollout Planner** | Product & UX Edge-Case, Privacy & Responsible AI Risk, Staged Rollout & Metrics | `adr-003-gatekeeper-staged-rollouts`, `privacy-responsible-ai-checklist` |
| `incident_triage` | **Incident Root-Cause Triage** | Log & Telemetry Correlator, Mitigation & Rollback, Postmortem & Follow-up | `runbook-feed-latency-spike`, `runbook-agent-guardrail-regression` |

---

## How to Use It

### Prerequisites
- **Python 3.12** managed with [`uv`](https://docs.astral.sh/uv/)
- **Node.js >= 20** and `npm`

### 1. Full-Stack Quickstart (Zero-Key Demo Mode)

```bash
# 1. Copy environment defaults (LLAMAFLOW_MODE=demo works with zero API keys)
cp .env.example .env

# 2. Install Python 3.12 backend & Node workspace dependencies (apps/web + apps/docs)
make setup

# 3. Terminal 1: Start FastAPI + Strawberry GraphQL + FAISS backend (port 8000)
make dev-api

# 4. Terminal 2: Start React 19 + StyleX + Lexical frontend (port 5173)
make dev-web

# 5. Optional Terminal 3: Start Meta Docusaurus documentation site
make dev-docs
```

Open `http://localhost:5173` to use:
- **Studio Workbench**: Author prompts in Lexical, attach `@context` FAISS artifacts, stream the 7-stage multi-agent DAG waterfall, and download the Llama Guard `RiskAuditCard` JSON.
- **Impact & Rollout Lab**: Run the 9-case A/B benchmark (`v1` vs `v2`) and test Gatekeeper `0% → 10% → 50% → 100%` canary shifts with automated regression rollback.
- **Knowledge & Safety**: Search the FAISS vector knowledge base and browse Relay-paginated workflow runs.

### 2. Try the GraphQL & SSE Endpoints Directly

```bash
# Health check
curl -s http://127.0.0.1:8000/health | python3 -m json.tool

# Stream real-time multi-agent DAG spans via SSE
curl -N -X POST http://127.0.0.1:8000/api/runs/stream \
  -H "Content-Type: application/json" \
  -d '{
    "workflow_id": "incident_triage",
    "prompt": "SEV-2: GraphQL P95 latency spiked to 2400ms after v2 deployment.",
    "variant": "v2",
    "mentioned_doc_ids": ["runbook-feed-latency-spike"]
  }'

# Test Gatekeeper automated rollback on SLO regression
curl -s http://127.0.0.1:8000/graphql \
  -H "Content-Type: application/json" \
  -d '{
    "query": "mutation { triggerRollbackCheck(workflowId: \"pr_review\", simulatedSafetyRate: 0.88, simulatedP95Ms: 2100.0) { workflowId v2TrafficPct status rollbackReason } }"
  }' | python3 -m json.tool
```

### 3. Switch to Live Meta Llama Inference

Update `.env` to connect to any OpenAI-compatible Meta Llama & Llama Guard endpoint:

```env
LLAMAFLOW_MODE=live
# Examples:
#   Ollama:      http://localhost:11434/v1
#   Llama Stack: http://localhost:5001/v1/openai/v1
#   Groq:        https://api.groq.com/openai/v1
#   Together AI: https://api.together.xyz/v1
LLAMA_BASE_URL=http://localhost:11434/v1
LLAMA_API_KEY=
LLAMA_MODEL=llama-3.3-70b-instruct
LLAMA_GUARD_MODEL=llama-guard-3-8b
```

### 4. Verification & Test Suite

```bash
make test        # Backend pytest (apps/api) + Frontend Jest (apps/web)
make eval        # A/B benchmark & CI regression gate (packages/evals)
make build       # Production builds for apps/web and apps/docs
cd apps/api && uv run python ../../scripts/e2e_smoke.py  # Live uvicorn E2E smoke test
```

---

## Project Structure & Documentation

```text
ai-agent-meta/
├── apps/
│   ├── api/                 # Python 3.12 + FastAPI + Strawberry GraphQL + FAISS + Llama Guard
│   ├── web/                 # React 19 + StyleX + Lexical + Jest
│   └── docs/                # Meta Docusaurus documentation site (Architecture, ADRs, Model Card)
├── packages/
│   └── evals/               # Curated benchmark dataset & A/B CI regression gate CLI
├── scripts/
│   └── e2e_smoke.py         # Live end-to-end API, SSE, Llama Guard & Rollout verification
├── .github/workflows/ci.yml # CI pipeline (pytest, Jest, evals, web & docs builds)
├── PLAN.md                  # Architecture blueprint
├── TASKS.md                 # Milestone checklist & verification gates (M1–M6 Complete)
└── Makefile                 # Unified developer commands
```

- **Architecture & ADRs**: [apps/docs/docs/intro.md](apps/docs/docs/intro.md) & [apps/docs/docs/adrs/](apps/docs/docs/adrs/)
- **Responsible AI Model Card**: [apps/docs/docs/responsible-ai-model-card.md](apps/docs/docs/responsible-ai-model-card.md)
- **Project Plan & Task Checklist**: [PLAN.md](PLAN.md) & [TASKS.md](TASKS.md)

---

## License

MIT — see [LICENSE](LICENSE).
