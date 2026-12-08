"""Domain models for LlamaFlow RAG, Multi-Agent DAG, Safety, and Rollouts."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Literal

from pydantic import BaseModel, Field


class KnowledgeDoc(BaseModel):
    """A pre-seeded or indexed engineering knowledge artifact."""

    doc_id: str
    title: str
    category: str
    tags: list[str] = Field(default_factory=list)
    priority: float = 1.0
    content: str
    token_count: int


class RetrievedChunk(BaseModel):
    """A retrieved knowledge document chunk with similarity score and token cost."""

    doc_id: str
    title: str
    category: str
    snippet: str
    similarity: float
    priority: float
    token_count: int
    mentioned: bool = False


class TokenBudgetReport(BaseModel):
    """Exact token budget allocation across prompt and FAISS-retrieved context."""

    max_tokens: int
    prompt_tokens: int
    context_tokens: int
    remaining_tokens: int
    utilization_pct: float
    included_chunks: list[RetrievedChunk] = Field(default_factory=list)
    dropped_chunks: list[RetrievedChunk] = Field(default_factory=list)


class HazardFinding(BaseModel):
    """Individual MLCommons S1-S14 or security/PII finding."""

    code: str
    name: str
    severity: Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"]
    triggered: bool
    evidence: str = ""


class SafetyVerdict(BaseModel):
    """Result from Llama Guard input or output safety check."""

    stage: Literal["input", "output"]
    passed: bool
    blocked: bool
    provider: str
    prompt_injection_detected: bool = False
    pii_detected: bool = False
    pii_types: list[str] = Field(default_factory=list)
    redacted_text: str = ""
    groundedness_score: float = 1.0
    bias_score: float = 0.0
    hazards: list[HazardFinding] = Field(default_factory=list)
    summary: str = ""


class RiskAuditCard(BaseModel):
    """Exportable Responsible AI Audit Card for a workflow run."""

    run_id: str
    workflow_id: str
    created_at: str
    overall_status: Literal["PASSED", "PASSED_WITH_REDACTION", "BLOCKED"]
    input_verdict: SafetyVerdict
    output_verdict: SafetyVerdict | None = None
    citations: list[str] = Field(default_factory=list)
    recommendations: list[str] = Field(default_factory=list)


class AgentSpan(BaseModel):
    """Execution trace span for a single stage or specialist agent in the DAG."""

    span_id: str
    stage: Literal[
        "context_retrieval",
        "input_safety_gate",
        "specialist_agent",
        "synthesizer",
        "output_safety_audit",
    ]
    agent_name: str
    status: Literal["COMPLETED", "BLOCKED", "SKIPPED", "FAILED"]
    started_at: str
    latency_ms: float
    prompt_tokens: int = 0
    completion_tokens: int = 0
    output_markdown: str = ""
    citations: list[str] = Field(default_factory=list)


class WorkflowDefinition(BaseModel):
    """Registered Product Engineering workflow metadata."""

    workflow_id: str
    title: str
    description: str
    sample_prompt: str
    default_mentions: list[str] = Field(default_factory=list)
    specialists: list[str] = Field(default_factory=list)


class WorkflowRun(BaseModel):
    """Completed (or blocked) workflow run with traces, metrics, and audit card."""

    run_id: str
    workflow_id: str
    variant: Literal["v1", "v2"] = "v2"
    mode: Literal["demo", "live"] = "demo"
    status: Literal["COMPLETED", "BLOCKED"]
    prompt: str
    sanitized_prompt: str
    final_output: str
    total_latency_ms: float
    total_tokens: int
    estimated_cost_usd: float
    quality_score: float
    groundedness_score: float
    safety_passed: bool
    time_saved_minutes: float
    token_budget: TokenBudgetReport
    spans: list[AgentSpan] = Field(default_factory=list)
    audit_card: RiskAuditCard
    created_at: str = Field(default_factory=lambda: datetime.now(UTC).isoformat())


class RolloutState(BaseModel):
    """Gatekeeper-style staged rollout configuration and live telemetry."""

    workflow_id: str
    v2_traffic_pct: int = Field(ge=0, le=100, default=25)
    safety_threshold: float = 0.95
    p95_latency_slo_ms: float = 1500.0
    status: Literal["ACTIVE", "ROLLED_BACK"] = "ACTIVE"
    rollback_reason: str | None = None
    updated_at: str = Field(default_factory=lambda: datetime.now(UTC).isoformat())


class TelemetrySummary(BaseModel):
    """Aggregated telemetry across workflow runs."""

    total_runs: int
    v1_runs: int
    v2_runs: int
    safety_pass_rate: float
    p50_latency_ms: float
    p95_latency_ms: float
    avg_quality_score: float
    avg_groundedness_score: float
    total_time_saved_minutes: float
