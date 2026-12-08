"""Integration tests for FastAPI health, Strawberry GraphQL, and SSE streaming endpoints."""

import json

from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app


def _client() -> TestClient:
    settings = Settings(llamaflow_mode="demo", llamaflow_db_path=":memory:")
    return TestClient(create_app(settings))


def test_health_and_graphql_queries() -> None:
    client = _client()
    health_resp = client.get("/health")
    assert health_resp.status_code == 200
    assert health_resp.json()["status"] == "ok"
    assert health_resp.json()["indexed_docs"] == 6

    gql_resp = client.post(
        "/graphql",
        json={
            "query": """
            query {
              health { status mode indexedDocs }
              workflows { workflowId title specialists }
              knowledgeDocs(query: "GraphQL pagination", topK: 2) { docId title similarity }
              rolloutStates { workflowId v2TrafficPct status }
            }
            """
        },
    )
    assert gql_resp.status_code == 200
    data = gql_resp.json()["data"]
    assert data["health"]["status"] == "ok"
    assert len(data["workflows"]) == 3
    assert len(data["knowledgeDocs"]) == 2
    assert len(data["rolloutStates"]) == 3


def test_graphql_mutations_create_run_and_trigger_rollback() -> None:
    client = _client()
    create_resp = client.post(
        "/graphql",
        json={
            "query": """
            mutation {
              createWorkflowRun(input: {
                workflowId: "spec_rollout",
                prompt: "Launch AI summary card with canary rollout and privacy audit.",
                variant: "v2",
                mentionedDocIds: ["adr-003-gatekeeper-staged-rollouts"]
              }) {
                runId
                status
                qualityScore
                groundednessScore
                auditCard { overallStatus citations }
              }
            }
            """
        },
    )
    assert create_resp.status_code == 200
    run = create_resp.json()["data"]["createWorkflowRun"]
    assert run["status"] == "COMPLETED"
    assert run["auditCard"]["overallStatus"] == "PASSED"

    rb_resp = client.post(
        "/graphql",
        json={
            "query": """
            mutation {
              triggerRollbackCheck(
                workflowId: "spec_rollout",
                simulatedSafetyRate: 0.85,
                simulatedP95Ms: 2400.0
              ) {
                workflowId
                v2TrafficPct
                status
                rollbackReason
              }
            }
            """
        },
    )
    assert rb_resp.status_code == 200
    rb = rb_resp.json()["data"]["triggerRollbackCheck"]
    assert rb["status"] == "ROLLED_BACK"
    assert rb["v2TrafficPct"] == 0


def test_sse_stream_endpoint_emits_spans_and_completed_run() -> None:
    client = _client()
    with client.stream(
        "POST",
        "/api/runs/stream",
        json={
            "workflow_id": "incident_triage",
            "prompt": "P95 latency spiked to 2400ms after v2 prompt push.",
            "variant": "v2",
            "mentioned_doc_ids": ["runbook-feed-latency-spike"],
        },
    ) as resp:
        assert resp.status_code == 200
        body = "".join(resp.iter_text())

    assert "event: span" in body
    assert "event: completed" in body
    completed_lines = [
        line[len("data: "):]
        for line in body.splitlines()
        if line.startswith("data: ")
    ]
    final_payload = json.loads(completed_lines[-1])
    assert final_payload["workflow_id"] == "incident_triage"
    assert final_payload["status"] == "COMPLETED"
    assert len(final_payload["spans"]) == 7
