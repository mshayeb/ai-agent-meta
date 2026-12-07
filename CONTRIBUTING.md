# Contributing to LlamaFlow

Thank you for helping improve **LlamaFlow**! This project is built on the Meta open-source stack (**React 19**, **StyleX**, **Lexical**, **GraphQL**, **FAISS**, **Meta Llama**, **Llama Guard**, **Jest**, **pytest**, and **Docusaurus**).

## Quick Local Setup

1. Copy `.env.example` to `.env` (Demo Mode works out of the box with zero API keys):
   ```bash
   cp .env.example .env
   ```
2. Install Python (`3.12` via `uv`) and Node workspace dependencies:
   ```bash
   make setup
   ```
3. Run the backend and frontend locally:
   ```bash
   make dev-api
   make dev-web
   ```

## Branching & Pull Requests

- Branch from `main` using descriptive prefixes (`feat/`, `fix/`, `docs/`, `eval/`).
- Keep changes focused and modular, preserving existing docstrings and type annotations.
- Add or update unit/integration tests for every new feature or bug fix.

## Required Verification Gates

Before opening a pull request, verify all checks pass locally:

```bash
make test-api    # Python backend pytest suite (apps/api)
make test-web    # Frontend Jest + React Testing Library suite (apps/web)
make eval        # A/B benchmark & safety regression gate (packages/evals)
make build       # Production builds for apps/web and apps/docs
```

## Extending LlamaFlow

- **Add a Product Engineering Workflow**: Register the workflow spec and specialist agent DAG in `apps/api/app/agents/`, add deterministic demo fixtures, and include benchmark cases in `packages/evals/`.
- **Add Knowledge Base Artifacts (ADRs / Runbooks)**: Place Markdown files under `apps/api/app/knowledge/` so the FAISS vector store indexes them automatically at startup.
- **Add Architecture Decision Records (ADRs)**: Document significant design choices under `apps/docs/docs/adrs/` and verify `make build-docs` succeeds with zero broken links.
