"""Registered Product Engineering workflows for LlamaFlow."""

from __future__ import annotations

from app.models import WorkflowDefinition

WORKFLOWS: dict[str, WorkflowDefinition] = {
    "pr_review": WorkflowDefinition(
        workflow_id="pr_review",
        title="PR & Architecture Review",
        description=(
            "Audits diffs and system designs for Relay/GraphQL coupling, StyleX performance, "
            "and Gatekeeper rollout safety using FAISS-retrieved ADRs."
        ),
        sample_prompt=(
            "Review PR #482 adding a GraphQL feed resolver with offset pagination, inline CSS "
            "styles in the feed card loop, and direct 100% production launch without feature flags."
        ),
        default_mentions=["adr-001-graphql-relay-caching", "adr-002-stylex-atomic-css"],
        specialists=[
            "Architecture & Coupling Agent",
            "Performance & Scalability Agent",
            "Rollout & Operability Agent",
        ],
    ),
    "spec_rollout": WorkflowDefinition(
        workflow_id="spec_rollout",
        title="Product Spec Risk & Rollout Planner",
        description=(
            "Evaluates product specs for UX edge cases, Responsible AI / privacy risks, and "
            "produces a Gatekeeper-style 1% -> 10% -> 50% -> 100% canary rollout plan."
        ),
        sample_prompt=(
            "Plan the staged rollout for an AI-assisted feed summarization module that logs user "
            "feedback snippets and targets P95 latency under 1500ms across mobile and web."
        ),
        default_mentions=[
            "adr-003-gatekeeper-staged-rollouts",
            "privacy-responsible-ai-checklist",
        ],
        specialists=[
            "Product & UX Edge-Case Agent",
            "Privacy & Responsible AI Risk Agent",
            "Staged Rollout & Metrics Agent",
        ],
    ),
    "incident_triage": WorkflowDefinition(
        workflow_id="incident_triage",
        title="Incident Root-Cause Triage",
        description=(
            "Correlates error logs and latency spikes with FAISS runbooks to generate ranked "
            "hypotheses, immediate rollback commands, and postmortem action items."
        ),
        sample_prompt=(
            "SEV-2 Alert: GraphQL feed endpoint P95 spiked to 2,850ms and safety pass rate dipped "
            "to 91% following v2 agent prompt deployment 12 minutes ago."
        ),
        default_mentions=[
            "runbook-feed-latency-spike",
            "runbook-agent-guardrail-regression",
        ],
        specialists=[
            "Log & Telemetry Correlator",
            "Mitigation & Rollback Agent",
            "Postmortem & Follow-up Agent",
        ],
    ),
}


def list_workflows() -> list[WorkflowDefinition]:
    """Return all registered workflows in display order."""
    return list(WORKFLOWS.values())


def get_workflow(workflow_id: str) -> WorkflowDefinition:
    """Return a workflow definition or raise KeyError."""
    if workflow_id not in WORKFLOWS:
        raise KeyError(f"Unknown workflow_id: {workflow_id}")
    return WORKFLOWS[workflow_id]
