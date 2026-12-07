# LlamaFlow — Project Plan & Architecture Blueprint

> **An open-source Responsible AI Agent Orchestration, Context Engineering, and Staged Rollout Impact Studio — built end-to-end on the Meta Open-Source Stack.**

---

## 1. Executive Summary

**LlamaFlow** is a production-grade showcase engineering workbench designed to demonstrate Senior/Staff-level **Software Engineer, Product** craft aligned with Meta's role requirements ([Meta Careers Job ID `9657291271065759`](https://www.metacareers.com/profile/job_details/9657291271065759/)).

Rather than building a generic chat wrapper, LlamaFlow solves a real Meta-scale product engineering problem: **how engineering teams author, context-ground, safety-audit, benchmark, and safely roll out multi-agent AI workflows with measurable engineering impact.**

LlamaFlow ships **dual-mode out of the box**:
- **Zero-Key Deterministic Demo Mode**: Runs locally with zero API keys or external services so any reviewer, recruiter, or CI pipeline can exercise every workflow, FAISS retrieval, Llama Guard audit, and A/B rollout simulation immediately.
- **Plug-and-Play Live Llama Mode**: Connects seamlessly to any OpenAI-compatible Meta Llama endpoint (**Ollama**, **Llama Stack**, **Groq**, or **Together AI**) and **Llama Guard** model via environment configuration.

---

## 2. Role-to-Architecture Signal Matrix (`9657291271065759`)

| Meta Job Qualification / Responsibility | How LlamaFlow Demonstrates It |
|---|---|
| **AI workflow integration & measurable impact** *(efficiency gains, quality improvements)* | Built-in **A/B Eval Lab** (`packages/evals`) comparing `v1` vs `v2` prompt/agent configs across Quality Score, Groundedness, Safety Pass Rate, P95 Latency, Token Cost, and Est. Engineering Review Time Saved. |
| **Responsible & ethical AI practices** *(risk assessment, bias mitigation, quality & accuracy reviews)* | Pre- and post-execution **Llama Guard Safety Gate** enforcing MLCommons S1–S14 hazard taxonomy, prompt-injection defense, PII detection/redaction, bias checks, groundedness scoring, and an exportable **Risk & Accuracy Audit Card**. |
| **Prompt / context engineering & agent orchestration** | Custom **Lexical** `@context` + `/workflow` composer paired with **FAISS** top-K semantic retrieval, live **Token Budgeter**, and a streaming **Multi-Agent DAG** (Retriever → Input Safety Gate → Parallel Specialist Agents → Synthesizer → Responsible AI Auditor). |
| **Custom user interfaces with modern frameworks** | **React 19** + **StyleX** atomic design system + **Lexical** extensible rich-text prompt editor + real-time **SSE** agent execution waterfall. |
| **Efficient, scalable systems & staged rollout / monitoring** | Typed **GraphQL** API (Relay-style cursor connections) + **Gatekeeper-style Staged Rollout Controller** (`0% → 10% → 50% → 100%` canary traffic slider) with automated rollback triggers on latency or safety regression. |
| **Code quality, testing, & technical documentation** | **Jest** + React Testing Library (`apps/web`), **pytest** (`apps/api`), automated eval regression gates (`packages/evals`), GitHub Actions CI, and a **Docusaurus** documentation site (`apps/docs`) with ADRs and a Responsible AI Model Card. |

---

## 3. Meta Open-Source Stack

Every major layer intentionally leverages Meta-created or Meta-championed open-source technologies:

| Layer | Technology | Purpose in LlamaFlow |
|---|---|---|
| **UI Framework** | **React 19** | Concurrent rendering, optimistic updates, interactive agent trace & rollout views |
| **Styling System** | **StyleX** (`@stylexjs/stylex`) | Zero-runtime atomic CSS-in-JS design tokens and themed UI components |
| **Prompt & Context Editor** | **Lexical** (`lexical`) | Rich-text composer with custom `@context` pill nodes (FAISS-backed) and `/workflow` slash commands |
| **API Layer** | **GraphQL** (Strawberry GraphQL + Relay-style pagination) | Strongly typed queries/mutations, cursor pagination for runs/audits, plus SSE trace streaming |
| **LLM & Orchestration** | **Meta Llama** (Llama 3.3 / 4 via OpenAI-compatible API + Demo Mode) | Multi-agent specialist execution, structured JSON findings, deterministic fallback |
| **Vector Search / RAG** | **FAISS** (`faiss-cpu`) | Local semantic vector retrieval over ADRs, runbooks, and engineering standards with token-budget pruning |
| **Responsible AI Gate** | **Llama Guard** (MLCommons S1–S14 taxonomy) | Pre-execution input guardrails + post-execution output safety, PII, bias, and groundedness audits |
| **Frontend Testing** | **Jest** + React Testing Library | Component, Lexical editor, StyleX, and state/API unit tests |
| **Backend & Eval Testing** | **pytest** + Python Eval CLI | Unit, GraphQL/SSE integration, FAISS retrieval, safety gate, and A/B regression tests |
| **Documentation** | **Docusaurus** (Meta) | Architecture overview, Mermaid diagrams, ADRs, Responsible AI Model Card, setup guide |

---

## 4. Pre-Loaded Product Engineering Workflows

LlamaFlow ships with three domain-authentic workflows tailored to Meta-scale product engineering:

1. **PR & Architecture Review**
   - **Input**: Pull request diff, system design snippet, or RFC.
   - **FAISS Retrieval**: Pulls relevant Architecture Decision Records (ADRs), scalability patterns, and API style guides.
   - **Parallel Specialists**: *Architecture & Coupling Agent*, *Performance & Scalability Agent*, *Rollout & Operability Agent*.
   - **Output**: Prioritized findings (`P0`–`P2`), concrete code/design recommendations, and grounded ADR citations.

2. **Product Spec Risk & Rollout Planner**
   - **Input**: Product requirements document (PRD) or feature launch brief.
   - **FAISS Retrieval**: Pulls privacy review checklists, Gatekeeper canary standards, and past launch postmortems.
   - **Parallel Specialists**: *Product & UX Edge-Case Agent*, *Privacy & Responsible AI Risk Agent*, *Staged Rollout & Metrics Agent*.
   - **Output**: Phased rollout plan (`1% → 10% → 50% → 100%`), guardrail metrics, kill-switch criteria, and risk mitigations.

3. **Incident Root-Cause Triage**
   - **Input**: Error logs, latency/error spikes, or alert payload.
   - **FAISS Retrieval**: Pulls service runbooks, historical incident postmortems, and dependency topology docs.
   - **Parallel Specialists**: *Log & Telemetry Correlator*, *Mitigation & Rollback Agent*, *Postmortem & Follow-up Agent*.
   - **Output**: Ranked root-cause hypotheses, immediate mitigation commands, communication update, and postmortem action items.

---

## 5. Key System Flows

### 5.1 Context Engineering & Token Budgeter
```mermaid
flowchart LR
    A["Lexical Editor (@context + prompt)"] --> B["FAISS Vector Index"]
    B --> C["Top-K Semantic Chunks + Similarity Scores"]
    C --> D["Token Budgeter (Priority & Window Pruning)"]
    D --> E["Live UI Token Meter + Grounded Prompt Payload"]
```

### 5.2 Multi-Agent DAG Execution & Responsible AI Gate
```mermaid
flowchart TD
    IN["User Prompt + Grounded Context"] --> IG["Input Llama Guard Gate (S1-S14, PII, Injection)"]
    IG -->|Blocked| BLK["Audit Card + Safe Refusal"]
    IG -->|Pass| PAR["Parallel Specialist Agents (SSE Streamed)"]
    PAR --> SYN["Synthesizer Agent"]
    SYN --> OG["Output Responsible AI Auditor (Bias, Groundedness, PII)"]
    OG --> OUT["Structured Findings + Exportable Risk Card"]
```

### 5.3 Gatekeeper-Style Staged Rollout & A/B Impact Lab
- **A/B Eval Lab**: Runs curated workflow benchmarks across `v1` (baseline prompt/single-pass) vs `v2` (context-engineered multi-agent DAG) and computes deltas in Quality, Groundedness, Safety Pass Rate, P95 Latency, Token Cost, and Estimated Time Saved.
- **Staged Rollout Controller**: Adjusts traffic allocation (`0% → 10% → 50% → 100%`) between `v1` and `v2`, tracks simulated live telemetry, and automatically triggers rollback to `v1` if safety pass rate drops below threshold or P95 latency exceeds SLO.

---

## 6. Monorepo Directory Layout

```text
ai-agent-meta/
├── apps/
│   ├── web/                     # React 19 + StyleX + Lexical + GraphQL + Jest
│   └── api/                     # Python 3.12 (uv) + FastAPI + Strawberry GraphQL + FAISS + pytest
├── packages/
│   └── evals/                   # Benchmark datasets, A/B eval CLI runner, regression gate
├── apps/docs/                   # Meta Docusaurus site (Architecture, ADRs, Model Card, Setup)
├── .github/
│   └── workflows/
│       └── ci.yml               # CI: pytest, Jest, eval regression check, web & docs builds
├── PLAN.md                      # This architecture blueprint
├── TASKS.md                     # Milestone & verification checklist
├── package.json                 # Root npm workspaces & orchestration scripts
├── .env.example                 # Dual-mode & live Llama configuration template
├── CONTRIBUTING.md              # Open-source contribution guide
├── LICENSE                      # MIT License
└── README.md                    # Showcase landing page, benchmarks, 1-command quickstart
```

---

## 7. Toolchain & Environment Notes

- **Node.js**: `v26.13.1` with `npm` workspaces (`apps/web`, `apps/docs`).
- **Python**: **Pinned to Python `3.12`** via `uv` (`apps/api` and `packages/evals`) so `faiss-cpu` and scientific dependencies resolve cleanly with prebuilt Apple Silicon wheels.
- **Zero-Key Default**: Running locally requires no paid API keys; setting `LLAMAFLOW_MODE=live` with `LLAMA_BASE_URL` / `LLAMA_API_KEY` switches seamlessly to live Meta Llama inference.
- **Verification Standard**: Every milestone enforces automated verification (`pytest`, `Jest`, eval regression thresholds, and production builds for both `apps/web` and `apps/docs`) before advancing.
