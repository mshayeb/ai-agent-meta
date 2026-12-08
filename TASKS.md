# LlamaFlow — Implementation Tasks & Verification Gates

> **Execution Workflow:** `Plan` (Done) → `Generate Tasks` (Done) → `Build & Test` (Milestones 1–5 Done) → **`E2E Verify & GitHub PR Release`** (Milestone 6 Done).

---

## Milestone 1: Monorepo Foundation & Developer Experience

- [x] **1.1 Root Workspace & Scripts**
  - Create root `package.json` configuring `npm` workspaces (`apps/web`, `apps/docs`) and unified scripts (`dev`, `dev:api`, `dev:web`, `test`, `test:api`, `test:web`, `eval`, `build`, `build:docs`).
  - Create root `Makefile` for quick single-command developer ergonomics (`make setup`, `make dev`, `make test`, `make eval`).
- [x] **1.2 Environment & Repo Hygiene**
  - Create `.gitignore` (Node, Python `.venv`, `.uv`, `dist`, `build`, `.docusaurus`, `.env`, SQLite DBs, coverage reports).
  - Create `.env.example` documenting `LLAMAFLOW_MODE=demo|live`, `LLAMA_BASE_URL`, `LLAMA_API_KEY`, `LLAMA_MODEL`, and `LLAMA_GUARD_MODEL`.
- [x] **1.3 Open-Source Governance & CI Skeleton**
  - Add `LICENSE` (MIT).
  - Add `CONTRIBUTING.md` covering code quality, testing gates, and workflow additions.
  - Add `.github/workflows/ci.yml` skeleton with jobs for `api-tests`, `web-tests-and-build`, `eval-regression-gate`, and `docs-build`.

**Milestone 1 Verification Gate**
- [x] `git status` shows clean tracked foundation files with no ignored artifacts.
- [x] Root `package.json` workspaces resolve and `.github/workflows/ci.yml` passes syntax validation.

---

## Milestone 2: Backend API, FAISS RAG, Multi-Agent Engine & Llama Guard (`apps/api`)

- [x] **2.1 Python 3.12 Project Setup (`uv`)**
  - Create `apps/api/pyproject.toml` pinned to `requires-python = ">=3.12,<3.13"` with FastAPI, Strawberry GraphQL, `faiss-cpu`, `numpy`, `pydantic`, `httpx`, `uvicorn`, `sse-starlette`, and `pytest`.
  - Initialize `.python-version` (`3.12`) and verify `uv sync` installs cleanly.
- [x] **2.2 Dual-Mode Meta Llama Provider**
  - Implement `LlamaProvider` interface with:
    - `DemoLlamaProvider`: deterministic, zero-key, domain-rich responses tailored per workflow & specialist role with realistic latency/token accounting.
    - `OpenAICompatibleLlamaProvider`: async client supporting Ollama, Llama Stack, Groq, and Together AI endpoints with graceful error reporting.
- [x] **2.3 FAISS Vector Store & Token Budgeter**
  - Implement local deterministic embedding generator + `FaissKnowledgeStore` (`faiss-cpu` inner-product index).
  - Pre-seed Meta-style engineering knowledge base (`apps/api/app/knowledge/`): ADRs, scalability & caching standards, Gatekeeper rollout checklists, privacy review guidelines, and incident runbooks.
  - Implement `TokenBudgeter` that ranks retrieved chunks by similarity + priority and prunes to fit target context window, returning exact token breakdown for the UI meter.
- [x] **2.4 Responsible AI Gate (`Llama Guard`)**
  - Implement `SafetyGate` supporting pre-execution (input) and post-execution (output) checks:
    - MLCommons hazard taxonomy (`S1`–`S14`) classification.
    - Prompt-injection & jailbreak pattern detection.
    - PII scanner & redactor (emails, tokens, keys, SSNs, internal secrets).
    - Bias/fairness and context-groundedness scoring.
    - Optional live Llama Guard model call when `LLAMAFLOW_MODE=live`.
  - Emit structured `RiskAuditCard` JSON exportable from the API and UI.
- [x] **2.5 Multi-Agent DAG Orchestrator**
  - Implement DAG execution engine supporting the 3 workflows (`pr_review`, `spec_rollout`, `incident_triage`) and `v1` (baseline single-pass) vs `v2` (context-grounded multi-agent parallel DAG) variants.
  - Emit real-time span events (`context_retrieval`, `input_safety_gate`, `specialist_agent`, `synthesizer`, `output_safety_audit`) over SSE (`/api/runs/{run_id}/stream`).
- [x] **2.6 GraphQL API & Gatekeeper Rollout Store**
  - Implement Strawberry GraphQL schema (`/graphql`) with Relay-style cursor connections (`workflows`, `knowledgeDocs`, `workflowRuns`, `rolloutState`, `evalSnapshots`) and mutations (`createWorkflowRun`, `updateRolloutAllocation`, `triggerRollbackCheck`).
  - Persist runs, telemetry (P50/P95 latency, token cost, safety pass rate), and rollout state in local SQLite (`apps/api/app/storage/`).
  - Implement automated rollback trigger when safety pass rate drops below threshold or P95 latency exceeds SLO.
- [x] **2.7 Backend Test Suite (`pytest`)**
  - Unit tests for `TokenBudgeter`, `FaissKnowledgeStore`, `SafetyGate` (including adversarial prompt-injection & PII test cases), `DemoLlamaProvider`, and `RolloutController` auto-rollback.
  - Integration tests for Strawberry GraphQL queries/mutations and FastAPI SSE trace streaming.

**Milestone 2 Verification Gate**
- [x] `uv run pytest` in `apps/api` passes 100% with zero failures.
- [x] GraphQL schema introspection & end-to-end SSE workflow stream verified locally.

---

## Milestone 3: Frontend Workbench — React 19 + StyleX + Lexical (`apps/web`)

- [x] **3.1 Vite + React 19 + StyleX + Jest Toolchain**
  - Scaffold `apps/web` with Vite, React 19, TypeScript, `@stylexjs/stylex` (and Vite StyleX plugin/Babel setup), GraphQL fetch client, and Jest + `@testing-library/react`.
- [x] **3.2 Meta-Inspired StyleX Design System & App Shell**
  - Define StyleX design tokens (`tokens.stylex.ts`) for colors, spacing, typography, elevation, and dark/light theme support.
  - Build responsive application shell with navigation across **Studio (Workbench)**, **Impact & Rollout Lab**, and **Knowledge & Safety Audit** views, plus a live `Demo / Live Llama` mode indicator.
- [x] **3.3 Lexical Prompt & Context Composer**
  - Build extensible **Lexical** editor component with:
    - Custom `@context` pill node + autocomplete popover backed by live GraphQL/FAISS search.
    - `/workflow` slash command menu to switch between *PR & Architecture Review*, *Spec Risk & Rollout Planner*, and *Incident Root-Cause Triage*, plus quick-load sample briefs.
    - Live **Token Budget Meter** showing prompt tokens vs retrieved FAISS context tokens vs remaining budget.
- [x] **3.4 Agent Execution Waterfall & Trace Viewer**
  - Subscribe to SSE run events and render a real-time execution waterfall showing each DAG stage, parallel specialist spans, latency (ms), token usage, and structured markdown/citation outputs.
- [x] **3.5 Responsible AI Audit Panel**
  - Display pre/post **Llama Guard** verdicts, MLCommons S1–S14 status badges, PII/prompt-injection flags, groundedness & bias scores, and a **Download Risk Audit Card (JSON/Markdown)** button.
- [x] **3.6 Frontend Test Suite (`Jest`)**
  - Write Jest + React Testing Library tests covering StyleX component rendering, Lexical `@context` / `/workflow` interactions, Token Budget Meter calculations, Execution Waterfall trace rendering, and Safety Audit Panel blocked/passed states.

**Milestone 3 Verification Gate**
- [x] `npm test` (Jest) in `apps/web` passes 100%.
- [x] `npm run build` in `apps/web` succeeds cleanly with zero TypeScript or StyleX compilation errors.

---

## Milestone 4: A/B Eval Lab, Benchmarks & Gatekeeper Rollouts (`packages/evals` + UI)

- [x] **4.1 Curated Benchmark Suite (`packages/evals`)**
  - Create benchmark cases covering all 3 Product Engineering workflows, plus adversarial prompt-injection, PII leakage, and bias edge cases.
- [x] **4.2 Python Eval Runner & Regression Gate**
  - Build CLI runner (`uv run python -m evals.run`) that executes `v1` vs `v2` across the benchmark dataset, scores Quality, Groundedness, Safety Pass Rate, P95 Latency, Token Cost, and Est. Time Saved, exports JSON + Markdown reports, and exits non-zero if regression thresholds fail.
- [x] **4.3 Impact & Rollout Lab UI (`apps/web`)**
  - Build side-by-side `v1` vs `v2` benchmark comparison cards and SVG/HTML metric charts in StyleX.
  - Build interactive **Gatekeeper Staged Rollout Controller**: `0% → 10% → 50% → 100%` canary slider, live telemetry breakdown, and a **"Simulate Regression"** test button demonstrating automatic rollback to `v1`.
- [x] **4.4 Eval & Rollout Tests**
  - Add `pytest` coverage for eval scoring/regression gates and `Jest` coverage for the Impact & Rollout Lab UI.

**Milestone 4 Verification Gate**
- [x] Eval CLI executes cleanly and passes all quality & safety thresholds.
- [x] `pytest` and `Jest` suites pass after integrating the Impact & Rollout Lab.

---

## Milestone 5: Meta Docusaurus Documentation Site (`apps/docs`)

- [x] **5.1 Docusaurus Initialization**
  - Scaffold `apps/docs` using `@docusaurus/core` + `@docusaurus/preset-classic` + `@docusaurus/theme-mermaid`.
- [x] **5.2 Technical Documentation & ADRs**
  - **Architecture Overview**: System diagrams, GraphQL + SSE flow, and Meta OSS stack rationale.
  - **ADR-001**: Dual-Mode Meta Llama Provider (Zero-Key Demo Mode vs OpenAI-Compatible Live Inference).
  - **ADR-002**: Local FAISS Vector Retrieval & Deterministic Token Budgeter.
  - **ADR-003**: Pre/Post Llama Guard Responsible AI Gate & Exportable Audit Cards.
  - **Responsible AI Model Card**: Intended use, hazard taxonomy coverage (S1–S14), limitations, and human-in-the-loop safeguards.
  - **Quickstart & Live Llama Guide**: Running with Demo Mode, Ollama, Llama Stack, Groq, and Together AI.

**Milestone 5 Verification Gate**
- [x] `npm run build` in `apps/docs` completes with zero errors and zero broken links.

---

## Milestone 6: End-to-End Verification, Open-Source Polish & GitHub Release

- [x] **6.1 Live End-to-End Smoke Verification**
  - Start API + Web locally and verify:
    - All 3 workflows execute end-to-end with streaming waterfall traces.
    - `@context` FAISS retrieval populates chunks and updates the token meter.
    - Adversarial prompt-injection / PII input is flagged/blocked by Llama Guard with an Audit Card.
    - Gatekeeper Rollout Lab shifts traffic and triggers automated rollback on simulated regression.
- [x] **6.2 Showcase `README.md` & Repo Polish**
  - Write a recruiter- and engineer-friendly root `README.md` with architecture diagram, Meta OSS stack badges, live benchmark comparison table generated from `packages/evals`, 1-command quickstart, and screenshots/walkthrough.
- [x] **6.3 Full CI Verification & GitHub Push**
  - Run full verification suite (`pytest`, `Jest`, `evals`, `web build`, `docs build`).
  - Organize clean git history and push to the user's GitHub as a public open-source repository (`gh repo create` or configured remote).

**Milestone 6 Verification Gate**
- [x] Every test suite, eval gate, and production build passes after final edits.
- [x] Public GitHub repository is pushed and live with passing GitHub Actions CI.
