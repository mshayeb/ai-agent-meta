"""Unit tests for FAISS knowledge indexing, semantic search, and TokenBudgeter."""

from app.rag import FaissKnowledgeStore, TokenBudgeter, embed_text, estimate_tokens


def test_faiss_store_loads_preseeded_artifacts() -> None:
    store = FaissKnowledgeStore()
    docs = store.list_docs()
    assert len(docs) == 6
    doc_ids = {d.doc_id for d in docs}
    assert "adr-001-graphql-relay-caching" in doc_ids
    assert "privacy-responsible-ai-checklist" in doc_ids


def test_embeddings_are_deterministic_and_normalized() -> None:
    v1 = embed_text("GraphQL Relay cursor pagination")
    v2 = embed_text("GraphQL Relay cursor pagination")
    assert (v1 == v2).all()
    norm = float((v1 @ v1) ** 0.5)
    assert abs(norm - 1.0) < 1e-4


def test_faiss_search_respects_mention_boost() -> None:
    store = FaissKnowledgeStore()
    results = store.search(
        "incident latency spike",
        top_k=3,
        boost_doc_ids=["adr-002-stylex-atomic-css"],
    )
    assert len(results) == 3
    assert results[0].doc_id == "adr-002-stylex-atomic-css"
    assert results[0].mentioned is True


def test_token_budgeter_enforces_limit_and_prioritizes_mentions() -> None:
    store = FaissKnowledgeStore()
    candidates = store.search(
        "GraphQL rollout safety latency",
        top_k=6,
        boost_doc_ids=["adr-003-gatekeeper-staged-rollouts"],
    )
    budgeter = TokenBudgeter(default_max_tokens=420)
    prompt = "Review this PR for GraphQL pagination and rollout."
    report = budgeter.build_budget(
        prompt=prompt,
        candidates=candidates,
        max_tokens=420,
        mentioned_doc_ids=["adr-003-gatekeeper-staged-rollouts"],
    )
    assert report.prompt_tokens == estimate_tokens(prompt)
    assert report.prompt_tokens + report.context_tokens <= 420
    assert len(report.included_chunks) >= 1
    assert report.included_chunks[0].doc_id == "adr-003-gatekeeper-staged-rollouts"
    assert len(report.dropped_chunks) >= 1
