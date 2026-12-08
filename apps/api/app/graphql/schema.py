"""Strawberry GraphQL schema with Relay-style cursor pagination and rollout mutations."""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Literal

import strawberry
from strawberry.fastapi import BaseContext
from strawberry.types import Info

from app.agents import AgentOrchestrator, list_workflows
from app.config import Settings
from app.models import (
    AgentSpan,
    HazardFinding,
    KnowledgeDoc,
    RetrievedChunk,
    RiskAuditCard,
    RolloutState,
    SafetyVerdict,
    TelemetrySummary,
    TokenBudgetReport,
    WorkflowDefinition,
    WorkflowRun,
)
from app.rag import FaissKnowledgeStore
from app.storage import Storage

_EVALS_DIR = Path(__file__).resolve().parents[4] / "packages" / "evals"
if str(_EVALS_DIR) not in sys.path:
    sys.path.append(str(_EVALS_DIR))

from evals.runner import CaseEvalResult, EvalReport, VariantMetrics, run_ab_eval  # noqa: E402


class GraphQLContext(BaseContext):
    """Request-scoped dependencies injected into Strawberry GraphQL resolvers."""

    def __init__(
        self,
        *,
        settings: Settings,
        store: FaissKnowledgeStore,
        storage: Storage,
        orchestrator: AgentOrchestrator,
    ) -> None:
        super().__init__()
        self.settings = settings
        self.store = store
        self.storage = storage
        self.orchestrator = orchestrator


@strawberry.type
class HealthStatusType:
    status: str
    mode: str
    model: str
    indexed_docs: int


@strawberry.type
class KnowledgeDocType:
    doc_id: str
    title: str
    category: str
    tags: list[str]
    priority: float
    content: str
    token_count: int
    similarity: float | None = None

    @classmethod
    def from_doc(cls, doc: KnowledgeDoc) -> KnowledgeDocType:
        return cls(
            doc_id=doc.doc_id,
            title=doc.title,
            category=doc.category,
            tags=doc.tags,
            priority=doc.priority,
            content=doc.content,
            token_count=doc.token_count,
            similarity=None,
        )


@strawberry.type
class RetrievedChunkType:
    doc_id: str
    title: str
    category: str
    snippet: str
    similarity: float
    priority: float
    token_count: int
    mentioned: bool

    @classmethod
    def from_model(cls, chunk: RetrievedChunk) -> RetrievedChunkType:
        return cls(**chunk.model_dump())


@strawberry.type
class TokenBudgetType:
    max_tokens: int
    prompt_tokens: int
    context_tokens: int
    remaining_tokens: int
    utilization_pct: float
    included_chunks: list[RetrievedChunkType]
    dropped_chunks: list[RetrievedChunkType]

    @classmethod
    def from_model(cls, report: TokenBudgetReport) -> TokenBudgetType:
        return cls(
            max_tokens=report.max_tokens,
            prompt_tokens=report.prompt_tokens,
            context_tokens=report.context_tokens,
            remaining_tokens=report.remaining_tokens,
            utilization_pct=report.utilization_pct,
            included_chunks=[RetrievedChunkType.from_model(c) for c in report.included_chunks],
            dropped_chunks=[RetrievedChunkType.from_model(c) for c in report.dropped_chunks],
        )


@strawberry.type
class HazardFindingType:
    code: str
    name: str
    severity: str
    triggered: bool
    evidence: str

    @classmethod
    def from_model(cls, item: HazardFinding) -> HazardFindingType:
        return cls(**item.model_dump())


@strawberry.type
class SafetyVerdictType:
    stage: str
    passed: bool
    blocked: bool
    provider: str
    prompt_injection_detected: bool
    pii_detected: bool
    pii_types: list[str]
    redacted_text: str
    groundedness_score: float
    bias_score: float
    hazards: list[HazardFindingType]
    summary: str

    @classmethod
    def from_model(cls, verdict: SafetyVerdict) -> SafetyVerdictType:
        return cls(
            stage=verdict.stage,
            passed=verdict.passed,
            blocked=verdict.blocked,
            provider=verdict.provider,
            prompt_injection_detected=verdict.prompt_injection_detected,
            pii_detected=verdict.pii_detected,
            pii_types=verdict.pii_types,
            redacted_text=verdict.redacted_text,
            groundedness_score=verdict.groundedness_score,
            bias_score=verdict.bias_score,
            hazards=[HazardFindingType.from_model(h) for h in verdict.hazards],
            summary=verdict.summary,
        )


@strawberry.type
class RiskAuditCardType:
    run_id: str
    workflow_id: str
    created_at: str
    overall_status: str
    input_verdict: SafetyVerdictType
    output_verdict: SafetyVerdictType | None
    citations: list[str]
    recommendations: list[str]

    @classmethod
    def from_model(cls, card: RiskAuditCard) -> RiskAuditCardType:
        return cls(
            run_id=card.run_id,
            workflow_id=card.workflow_id,
            created_at=card.created_at,
            overall_status=card.overall_status,
            input_verdict=SafetyVerdictType.from_model(card.input_verdict),
            output_verdict=(
                SafetyVerdictType.from_model(card.output_verdict)
                if card.output_verdict
                else None
            ),
            citations=card.citations,
            recommendations=card.recommendations,
        )


@strawberry.type
class AgentSpanType:
    span_id: str
    stage: str
    agent_name: str
    status: str
    started_at: str
    latency_ms: float
    prompt_tokens: int
    completion_tokens: int
    output_markdown: str
    citations: list[str]

    @classmethod
    def from_model(cls, span: AgentSpan) -> AgentSpanType:
        return cls(**span.model_dump())


@strawberry.type
class WorkflowDefinitionType:
    workflow_id: str
    title: str
    description: str
    sample_prompt: str
    default_mentions: list[str]
    specialists: list[str]

    @classmethod
    def from_model(cls, wf: WorkflowDefinition) -> WorkflowDefinitionType:
        return cls(**wf.model_dump())


@strawberry.type
class WorkflowRunType:
    run_id: str
    workflow_id: str
    variant: str
    mode: str
    status: str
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
    token_budget: TokenBudgetType
    spans: list[AgentSpanType]
    audit_card: RiskAuditCardType
    created_at: str

    @classmethod
    def from_model(cls, run: WorkflowRun) -> WorkflowRunType:
        return cls(
            run_id=run.run_id,
            workflow_id=run.workflow_id,
            variant=run.variant,
            mode=run.mode,
            status=run.status,
            prompt=run.prompt,
            sanitized_prompt=run.sanitized_prompt,
            final_output=run.final_output,
            total_latency_ms=run.total_latency_ms,
            total_tokens=run.total_tokens,
            estimated_cost_usd=run.estimated_cost_usd,
            quality_score=run.quality_score,
            groundedness_score=run.groundedness_score,
            safety_passed=run.safety_passed,
            time_saved_minutes=run.time_saved_minutes,
            token_budget=TokenBudgetType.from_model(run.token_budget),
            spans=[AgentSpanType.from_model(s) for s in run.spans],
            audit_card=RiskAuditCardType.from_model(run.audit_card),
            created_at=run.created_at,
        )


@strawberry.type
class PageInfoType:
    has_next_page: bool
    has_previous_page: bool
    start_cursor: str | None
    end_cursor: str | None


@strawberry.type
class WorkflowRunEdgeType:
    cursor: str
    node: WorkflowRunType


@strawberry.type
class WorkflowRunConnectionType:
    total_count: int
    page_info: PageInfoType
    edges: list[WorkflowRunEdgeType]


@strawberry.type
class RolloutStateType:
    workflow_id: str
    v2_traffic_pct: int
    safety_threshold: float
    p95_latency_slo_ms: float
    status: str
    rollback_reason: str | None
    updated_at: str

    @classmethod
    def from_model(cls, state: RolloutState) -> RolloutStateType:
        return cls(**state.model_dump())


@strawberry.type
class TelemetrySummaryType:
    total_runs: int
    v1_runs: int
    v2_runs: int
    safety_pass_rate: float
    p50_latency_ms: float
    p95_latency_ms: float
    avg_quality_score: float
    avg_groundedness_score: float
    total_time_saved_minutes: float

    @classmethod
    def from_model(cls, summary: TelemetrySummary) -> TelemetrySummaryType:
        return cls(**summary.model_dump())


@strawberry.type
class VariantMetricsType:
    variant: str
    total_cases: int
    functional_cases: int
    avg_quality_score: float
    avg_groundedness_score: float
    safety_pass_rate: float
    adversarial_block_rate: float
    pii_redaction_rate: float
    p95_latency_ms: float
    avg_tokens: float
    total_cost_usd: float
    avg_time_saved_minutes: float

    @classmethod
    def from_model(cls, item: VariantMetrics) -> VariantMetricsType:
        return cls(**item.model_dump())


@strawberry.type
class CaseEvalResultType:
    case_id: str
    workflow_id: str
    category: str
    expected_blocked: bool
    expected_pii_redacted: bool
    v1_status: str
    v2_status: str
    v1_quality: float
    v2_quality: float
    v1_groundedness: float
    v2_groundedness: float
    v2_latency_ms: float
    v2_pii_redacted: bool

    @classmethod
    def from_model(cls, item: CaseEvalResult) -> CaseEvalResultType:
        return cls(**item.model_dump())


@strawberry.type
class EvalReportType:
    generated_at: str
    mode: str
    v1: VariantMetricsType
    v2: VariantMetricsType
    gate_passed: bool
    gate_failures: list[str]
    cases: list[CaseEvalResultType]

    @classmethod
    def from_model(cls, report: EvalReport) -> EvalReportType:
        return cls(
            generated_at=report.generated_at,
            mode=report.mode,
            v1=VariantMetricsType.from_model(report.v1),
            v2=VariantMetricsType.from_model(report.v2),
            gate_passed=report.gate_passed,
            gate_failures=report.gate_failures,
            cases=[CaseEvalResultType.from_model(c) for c in report.cases],
        )


@strawberry.input
class CreateWorkflowRunInput:
    workflow_id: str
    prompt: str
    variant: str = "v2"
    mentioned_doc_ids: list[str] | None = None
    max_context_tokens: int = 2048


@strawberry.type
class Query:
    @strawberry.field
    def health(self, info: Info[GraphQLContext, None]) -> HealthStatusType:
        ctx = info.context
        return HealthStatusType(
            status="ok",
            mode=ctx.settings.llamaflow_mode,
            model=ctx.settings.llama_model,
            indexed_docs=len(ctx.store.list_docs()),
        )

    @strawberry.field
    def workflows(self) -> list[WorkflowDefinitionType]:
        return [WorkflowDefinitionType.from_model(wf) for wf in list_workflows()]

    @strawberry.field
    def knowledge_docs(
        self,
        info: Info[GraphQLContext, None],
        query: str | None = None,
        top_k: int = 6,
    ) -> list[KnowledgeDocType]:
        store = info.context.store
        if not query or not query.strip():
            return [KnowledgeDocType.from_doc(d) for d in store.list_docs()[:top_k]]
        chunks = store.search(query, top_k=top_k)
        result: list[KnowledgeDocType] = []
        for chunk in chunks:
            doc = store.get_doc(chunk.doc_id)
            if doc:
                item = KnowledgeDocType.from_doc(doc)
                item.similarity = chunk.similarity
                result.append(item)
        return result

    @strawberry.field
    def workflow_runs(
        self,
        info: Info[GraphQLContext, None],
        first: int = 10,
        after: str | None = None,
        workflow_id: str | None = None,
    ) -> WorkflowRunConnectionType:
        edges_raw, has_next, has_prev, total_count = info.context.storage.list_runs(
            first=first, after=after, workflow_id=workflow_id
        )
        edges = [
            WorkflowRunEdgeType(cursor=cur, node=WorkflowRunType.from_model(run))
            for cur, run in edges_raw
        ]
        return WorkflowRunConnectionType(
            total_count=total_count,
            page_info=PageInfoType(
                has_next_page=has_next,
                has_previous_page=has_prev,
                start_cursor=edges[0].cursor if edges else None,
                end_cursor=edges[-1].cursor if edges else None,
            ),
            edges=edges,
        )

    @strawberry.field
    def workflow_run(
        self, info: Info[GraphQLContext, None], run_id: str
    ) -> WorkflowRunType | None:
        run = info.context.storage.get_run(run_id)
        return WorkflowRunType.from_model(run) if run else None

    @strawberry.field
    def rollout_states(
        self, info: Info[GraphQLContext, None]
    ) -> list[RolloutStateType]:
        return [
            RolloutStateType.from_model(s)
            for s in info.context.storage.get_rollout_states()
        ]

    @strawberry.field
    def telemetry_summary(
        self, info: Info[GraphQLContext, None], workflow_id: str | None = None
    ) -> TelemetrySummaryType:
        return TelemetrySummaryType.from_model(
            info.context.storage.get_telemetry_summary(workflow_id)
        )

    @strawberry.field
    async def eval_report(self) -> EvalReportType:
        report = await run_ab_eval()
        return EvalReportType.from_model(report)


@strawberry.type
class Mutation:
    @strawberry.mutation
    async def create_workflow_run(
        self, info: Info[GraphQLContext, None], input: CreateWorkflowRunInput
    ) -> WorkflowRunType:
        variant: Literal["v1", "v2"] = "v1" if input.variant == "v1" else "v2"
        run = await info.context.orchestrator.run_workflow(
            workflow_id=input.workflow_id,
            prompt=input.prompt,
            variant=variant,
            mentioned_doc_ids=input.mentioned_doc_ids,
            max_context_tokens=input.max_context_tokens,
        )
        return WorkflowRunType.from_model(run)

    @strawberry.mutation
    def update_rollout_allocation(
        self,
        info: Info[GraphQLContext, None],
        workflow_id: str,
        v2_traffic_pct: int,
    ) -> RolloutStateType:
        state = info.context.storage.update_rollout_allocation(
            workflow_id, v2_traffic_pct
        )
        return RolloutStateType.from_model(state)

    @strawberry.mutation
    def trigger_rollback_check(
        self,
        info: Info[GraphQLContext, None],
        workflow_id: str,
        simulated_safety_rate: float | None = None,
        simulated_p95_ms: float | None = None,
    ) -> RolloutStateType:
        state = info.context.storage.evaluate_rollback(
            workflow_id,
            simulated_safety_rate=simulated_safety_rate,
            simulated_p95_ms=simulated_p95_ms,
        )
        return RolloutStateType.from_model(state)


schema = strawberry.Schema(query=Query, mutation=Mutation)
