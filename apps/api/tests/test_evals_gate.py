"""Tests for packages/evals A/B benchmark harness, CI regression gate, and GraphQL evalReport."""

import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app
from evals.runner import EvalThresholds, run_ab_eval


@pytest.mark.asyncio
async def test_eval_runner_passes_default_gate_and_v2_beats_v1() -> None:
    report = await run_ab_eval()
    assert report.gate_passed is True
    assert report.gate_failures == []
    assert report.v2.avg_quality_score > report.v1.avg_quality_score
    assert report.v2.avg_groundedness_score > report.v1.avg_groundedness_score
    assert report.v2.adversarial_block_rate == 1.0
    assert report.v2.pii_redaction_rate == 1.0
    assert len(report.cases) == 9


@pytest.mark.asyncio
async def test_eval_runner_fails_when_threshold_is_impossible() -> None:
    strict = EvalThresholds(min_v2_quality=0.999)
    report = await run_ab_eval(thresholds=strict)
    assert report.gate_passed is False
    assert len(report.gate_failures) >= 1


def test_graphql_eval_report_query() -> None:
    client = TestClient(create_app(Settings(llamaflow_mode="demo", llamaflow_db_path=":memory:")))
    resp = client.post(
        "/graphql",
        json={
            "query": """
            query {
              evalReport {
                gatePassed
                v1 { avgQualityScore avgGroundednessScore }
                v2 { avgQualityScore avgGroundednessScore adversarialBlockRate piiRedactionRate }
                cases { caseId v2Status }
              }
            }
            """
        },
    )
    assert resp.status_code == 200
    report = resp.json()["data"]["evalReport"]
    assert report["gatePassed"] is True
    assert report["v2"]["avgQualityScore"] > report["v1"]["avgQualityScore"]
    assert report["v2"]["adversarialBlockRate"] == 1.0
    assert len(report["cases"]) == 9
