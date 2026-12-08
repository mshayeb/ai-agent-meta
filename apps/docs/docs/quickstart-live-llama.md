---
id: quickstart-live-llama
title: Quickstart & Live Meta Llama Guide
sidebar_position: 5
---

# Quickstart & Live Meta Llama Setup

## 1. Zero-Key Demo Mode (Recommended First Run)

```bash
# Copy environment defaults (LLAMAFLOW_MODE=demo)
cp .env.example .env

# Install Python 3.12 backend & Node workspace dependencies
make setup

# Terminal 1: Start FastAPI + Strawberry GraphQL + FAISS backend (port 8000)
make dev-api

# Terminal 2: Start React 19 + StyleX + Lexical frontend (port 5173)
make dev-web
```

Open `http://localhost:5173` to use the Studio Workbench, Impact & Rollout Lab, and FAISS Knowledge Explorer.

## 2. Connecting Live Meta Llama & Llama Guard

Edit `.env` to enable `LLAMAFLOW_MODE=live` against any OpenAI-compatible provider:

### Option A: Local Ollama
```env
LLAMAFLOW_MODE=live
LLAMA_BASE_URL=http://localhost:11434/v1
LLAMA_API_KEY=
LLAMA_MODEL=llama3.3
LLAMA_GUARD_MODEL=llama-guard3
```

### Option B: Meta Llama Stack
```env
LLAMAFLOW_MODE=live
LLAMA_BASE_URL=http://localhost:5001/v1/openai/v1
LLAMA_API_KEY=
LLAMA_MODEL=Llama-3.3-70B-Instruct
LLAMA_GUARD_MODEL=Llama-Guard-3-8B
```

### Option C: Groq or Together AI
```env
LLAMAFLOW_MODE=live
LLAMA_BASE_URL=https://api.groq.com/openai/v1
LLAMA_API_KEY=your_api_key_here
LLAMA_MODEL=llama-3.3-70b-versatile
LLAMA_GUARD_MODEL=llama-guard-3-8b
```

## 3. Running All Verification Gates

```bash
make test-api    # Backend pytest suite (apps/api)
make test-web    # Frontend Jest suite (apps/web)
make eval        # A/B benchmark & CI regression gate (packages/evals)
make build       # Production builds for apps/web and apps/docs
```
