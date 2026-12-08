---
id: adr-002-faiss-local-rag-budgeter
title: "ADR-002: Local FAISS RAG & Token Budgeter"
sidebar_position: 2
---

# ADR-002: Local FAISS Vector Retrieval & Deterministic Token Budgeter

## Status
Accepted

## Context
Multi-agent engineering workflows need repeatable grounding in internal Architecture Decision Records (ADRs), privacy checklists, and incident runbooks without silently truncating prompts or downloading multi-hundred-megabyte embedding weights on startup.

## Decision
1. **Deterministic Local Embeddings (`apps/api/app/rag/embeddings.py`)**: Project text into a 256-dimensional L2-normalized `float32` vector using unigram, bigram, and character trigram hashing.
2. **FAISS `IndexFlatIP` Store (`apps/api/app/rag/faiss_store.py`)**: Index Markdown artifacts from `apps/api/app/knowledge/` at startup and support explicit `@context` mention boosting so engineer-selected artifacts rank first.
3. **Priority-Aware `TokenBudgeter` (`apps/api/app/rag/budgeter.py`)**: Pack highest-priority chunks within `max_tokens` (`2048` default), returning exact `included_chunks`, `dropped_chunks`, and utilization metrics for the Lexical UI meter.

## Consequences
- Zero cold-start model downloads and deterministic retrieval results across local and CI runs.
- Full visibility into what context entered the prompt and what was pruned.
