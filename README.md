# LlamaFlow

**Responsible AI Agent Orchestration, Context Engineering, and Staged Rollout Impact Studio — built end-to-end on the Meta Open-Source Stack.**

![Meta Stack](https://img.shields.io/badge/Stack-React%2019%20%7C%20StyleX%20%7C%20Lexical%20%7C%20GraphQL%20%7C%20FAISS%20%7C%20Llama-0866FF?style=flat-square)
![Safety](https://img.shields.io/badge/Safety-Llama%20Guard%20S1--S14-16A34A?style=flat-square)
![Python](https://img.shields.io/badge/Python-3.12%20(uv)-3776AB?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)

---

## Project Description

**LlamaFlow** is an open-source engineering workbench that demonstrates how product engineering teams can **author, context-ground, safety-audit, benchmark, and safely roll out** multi-agent AI workflows with measurable engineering impact.

Instead of a generic chatbot wrapper, LlamaFlow focuses on real production engineering concerns:
- **Context Engineering & Token Budgeting**: Grounds prompts in Architecture Decision Records (ADRs), privacy checklists, and incident runbooks indexed in **FAISS**, with priority-aware context packing and explicit `@mention` boosting.
- **Responsible AI by Default**: Runs pre- and post-execution **Llama Guard** checks covering the MLCommons `S1`–`S14` hazard taxonomy, prompt-injection defense, automated PII redaction, groundedness scoring, and exportable `RiskAuditCard` artifacts.
- **Multi-Agent DAG Orchestration**: Compares a single-pass baseline (`v1`) against a context-grounded parallel specialist DAG + synthesizer (`v2`), streaming execution spans in real time over Server-Sent Events (SSE).
- **Gatekeeper-Style Staged Rollouts**: Tracks P50/P95 latency, safety pass rate, quality, and time saved in SQLite, with automated rollback triggers (`v2_traffic_pct -> 0%`) when safety or tail-latency SLOs regress.
- **Zero-Key Demo Mode + Live Meta Llama**: Works out of the box with zero API keys (`LLAMAFLOW_MODE=demo`), or switches seamlessly to live **Meta Llama** / **Llama Guard** via Ollama, Llama Stack, Groq, or Together AI (`LLAMAFLOW_MODE=live`).

---

## Meta Open-Source Stack

| Layer | Technology | Role in LlamaFlow |
|---|---|---|
| **LLM & Safety** | **Meta Llama & Llama Guard** | Multi-agent reasoning, `S1`–`S14` hazard screening, PII & injection defense |
| **Vector Search / RAG** | **FAISS** (`faiss-cpu`) | Local `IndexFlatIP` semantic retrieval over ADRs, checklists, and runbooks |
| **API Layer** | **GraphQL** (Strawberry GraphQL) | Typed queries/mutations, Relay-style cursor pagination (`edges`, `pageInfo`), plus SSE streaming |
| **UI Framework** | **React 19** *(Milestone 3)* | Concurrent workbench UI, streaming waterfall trace, and rollout lab |
| **Styling System** | **StyleX** *(Milestone 3)* | Atomic CSS-in-JS design tokens and light/dark theme parity |
| **Prompt Composer** | **Lexical** *(Milestone 3)* | Rich-text editor with `@context` FAISS pill nodes and `/workflow` commands |
| **Testing** | **pytest** & **Jest** | Unit/integration test suites (`pytest` live; `Jest` in Milestone 3) |
| **Documentation** | **Docusaurus** *(Milestone 5)* | Interactive architecture docs, ADRs, and Responsible AI Model Card |

---

## Architecture & System Diagrams

### 1. High-Level System Architecture

```mermaid
flowchart LR
    UI["Frontend Workbench<br/>React 19 + StyleX + Lexical<br/>(Milestone 3)"] -->|GraphQL + SSE| API["FastAPI + Strawberry GraphQL<br/>apps/api/app/main.py"]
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

### 1. Quickstart (Zero-Key Demo Mode)

```bash
# 1. Copy environment defaults (LLAMAFLOW_MODE=demo works with zero API keys)
cp .env.example .env

# 2. Install Python 3.12 backend dependencies (including faiss-cpu, FastAPI, Strawberry)
cd apps/api && uv sync --python 3.12

# 3. Start the backend API server (from repo root)
make dev-api
```

The API server starts at `http://127.0.0.1:8000`:
- **Health Check**: `GET http://127.0.0.1:8000/health`
- **GraphQL Playground / Endpoint**: `http://127.0.0.1:8000/graphql`
- **SSE Trace Stream**: `POST http://127.0.0.1:8000/api/runs/stream`

### 2. Try the GraphQL & SSE Endpoints

**Check API health:**
```bash
curl -s http://127.0.0.1:8000/health | python3 -m json.tool
```

**Execute a context-grounded `v2` workflow run via GraphQL:**
```bash
curl -s http://127.0.0.1:8000/graphql \
  -H "Content-Type: application/json" \
  -d '{
    "query": "mutation { createWorkflowRun(input: { workflowId: \"pr_review\", prompt: \"Review GraphQL feed resolver using offset pagination and inline styles.\", variant: \"v2\", mentionedDocIds: [\"adr-001-graphql-relay-caching\"] }) { runId status qualityScore groundednessScore safetyPassed auditCard { overallStatus citations } } }"
  }' | python3 -m json.tool
```

**Stream real-time multi-agent DAG spans via SSE:**
```bash
curl -N -X POST http://127.0.0.1:8000/api/runs/stream \
  -H "Content-Type: application/json" \
  -d '{
    "workflow_id": "incident_triage",
    "prompt": "SEV-2: GraphQL P95 latency spiked to 2400ms after v2 deployment.",
    "variant": "v2",
    "mentioned_doc_ids": ["runbook-feed-latency-spike"]
  }'
```

**Test Gatekeeper automated rollback on SLO regression:**
```bash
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

### 4. Run Tests

```bash
# Backend unit & integration tests (FAISS, Llama Guard, DAG, SQLite, GraphQL, SSE)
make test-api
```

---

## Project Structure & Roadmap

```text
ai-agent-meta/
├── apps/
│   ├── api/                 # Python 3.12 + FastAPI + Strawberry GraphQL + FAISS + Llama Guard
│   ├── web/                 # (Milestone 3) React 19 + StyleX + Lexical + Jest
│   └── docs/                # (Milestone 5) Meta Docusaurus documentation site
├── packages/
│   └── evals/               # (Milestone 4) A/B eval dataset & regression gate CLI
├── .github/workflows/ci.yml # CI pipeline (pytest, Jest, evals, docs)
├── PLAN.md                  # Architecture blueprint
├── TASKS.md                 # Milestone checklist & verification gates
└── Makefile                 # Unified developer commands
```

- **Milestone 1**: Monorepo foundation, governance, and CI skeleton — **Complete**
- **Milestone 2**: Backend API, FAISS RAG, Multi-Agent DAG, Llama Guard & `pytest` suite — **Complete**
- **Milestone 3–6**: Frontend Workbench (`React 19 + StyleX + Lexical`), `packages/evals` A/B Lab, Docusaurus docs, and E2E polish — see [PLAN.md](PLAN.md) and [TASKS.md](TASKS.md).

---

## License

MIT — see [LICENSE](LICENSE).
