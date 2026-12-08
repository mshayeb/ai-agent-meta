"""Unit tests for SQLite Relay cursor pagination, telemetry, and Gatekeeper auto-rollback."""

import pytest

from app.agents import AgentOrchestrator
from app.config import Settings
from app.rag import FaissKnowledgeStore, TokenBudgeter
from app.safety import SafetyGate
from app.storage import Storage


@pytest.mark.asyncio
async def test_relay_pagination_and_telemetry() -> None:
    settings = Settings(llamaflow_mode="demo", llamaflow_db_path=":memory:")
    storage = Storage(":memory:")
    orch = AgentOrchestrator(
        settings=settings,
        store=FaissKnowledgeStore(),
        budgeter=TokenBudgeter(),
        safety_gate=SafetyGate(settings),
        storage=storage,
    )

    for idx in range(3):
        await orch.run_workflow(
            workflow_id="pr_review",
            prompt=f"Review PR #{idx} for GraphQL cursor caching.",
            variant="v2",
        )

    edges1, has_next1, has_prev1, total = storage.list_runs(first=2)
    assert total == 3
    assert len(edges1) == 2
    assert has_next1 is True
    assert has_prev1 is False

    edges2, has_next2, has_prev2, _ = storage.list_runs(first=2, after=edges1[-1][0])
    assert len(edges2) == 1
    assert has_next2 is False
    assert has_prev2 is True

    summary = storage.get_telemetry_summary("pr_review")
    assert summary.total_runs == 3
    assert summary.v2_runs == 3
    assert summary.safety_pass_rate == 1.0
    assert summary.p95_latency_ms > 0.0


def test_gatekeeper_rollout_and_auto_rollback_on_slo_breach() -> None:
    storage = Storage(":memory:")
    updated = storage.update_rollout_allocation("pr_review", 50)
    assert updated.v2_traffic_pct == 50
    assert updated.status == "ACTIVE"

    # Healthy metrics keep rollout active
    healthy = storage.evaluate_rollback(
        "pr_review", simulated_safety_rate=0.99, simulated_p95_ms=820.0
    )
    assert healthy.status == "ACTIVE"
    assert healthy.v2_traffic_pct == 50

    # Latency & safety regression triggers automatic rollback to 0%
    rolled_back = storage.evaluate_rollback(
        "pr_review", simulated_safety_rate=0.88, simulated_p95_ms=2100.0
    )
    assert rolled_back.status == "ROLLED_BACK"
    assert rolled_back.v2_traffic_pct == 0
    assert rolled_back.rollback_reason is not None
    assert "Safety pass rate" in rolled_back.rollback_reason
    assert "P95 latency" in rolled_back.rollback_reason
