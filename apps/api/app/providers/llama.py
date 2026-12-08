"""Dual-mode Meta Llama provider: deterministic zero-key Demo Mode + Live OpenAI-compatible."""

from __future__ import annotations

import hashlib
from abc import ABC, abstractmethod

import httpx
from pydantic import BaseModel

from app.config import Settings
from app.rag.budgeter import estimate_tokens


class LlamaCompletion(BaseModel):
    """Normalized completion payload returned by any LlamaProvider."""

    text: str
    prompt_tokens: int
    completion_tokens: int
    latency_ms: float
    model: str
    mode: str


class LlamaProvider(ABC):
    """Abstract base class for Meta Llama completion providers."""

    @abstractmethod
    async def complete(
        self,
        *,
        system_prompt: str,
        user_prompt: str,
        workflow_id: str,
        role_hint: str,
        context_titles: list[str] | None = None,
    ) -> LlamaCompletion:
        """Generate a completion for an agent role."""


def _deterministic_jitter(seed_text: str, base_ms: float, spread_ms: float) -> float:
    digest = hashlib.sha256(seed_text.encode("utf-8")).digest()
    fraction = int.from_bytes(digest[:4], "big") / 0xFFFFFFFF
    return round(base_ms + fraction * spread_ms, 1)


def _format_citations(context_titles: list[str]) -> str:
    if not context_titles:
        return "_No internal ADR/runbook artifacts attached._"
    return ", ".join(f"`[{title}]`" for title in context_titles[:3])


class DemoLlamaProvider(LlamaProvider):
    """Deterministic zero-key provider producing domain-rich Meta-style engineering outputs."""

    def __init__(self, model: str = "llama-3.3-70b-instruct (demo)") -> None:
        self.model = model

    async def complete(
        self,
        *,
        system_prompt: str,
        user_prompt: str,
        workflow_id: str,
        role_hint: str,
        context_titles: list[str] | None = None,
    ) -> LlamaCompletion:
        titles = context_titles or []
        citations = _format_citations(titles)
        prompt_tokens = estimate_tokens(system_prompt) + estimate_tokens(user_prompt)

        if role_hint == "baseline_v1":
            text = self._render_v1_baseline(workflow_id, user_prompt)
            latency_ms = _deterministic_jitter(f"{workflow_id}:{role_hint}:{user_prompt[:40]}", 480.0, 140.0)
        elif role_hint == "synthesizer":
            text = self._render_synthesizer(workflow_id, user_prompt, citations)
            latency_ms = _deterministic_jitter(f"{workflow_id}:{role_hint}:{user_prompt[:40]}", 190.0, 75.0)
        else:
            text = self._render_specialist(workflow_id, role_hint, user_prompt, citations)
            latency_ms = _deterministic_jitter(f"{workflow_id}:{role_hint}:{user_prompt[:40]}", 160.0, 90.0)

        completion_tokens = estimate_tokens(text)
        return LlamaCompletion(
            text=text,
            prompt_tokens=prompt_tokens,
            completion_tokens=completion_tokens,
            latency_ms=latency_ms,
            model=self.model,
            mode="demo",
        )

    def _render_v1_baseline(self, workflow_id: str, user_prompt: str) -> str:
        snippet = " ".join(user_prompt.split())[:140]
        return (
            f"### Baseline Review ({workflow_id} — v1 single-pass)\n"
            f"Prompt summary: _{snippet}..._\n\n"
            "- **General Observation**: Verify edge-case error handling, add unit tests, and monitor latency after deployment.\n"
            "- **Suggested Next Step**: Perform manual peer review before merging or ramping production traffic.\n"
            "- **Note**: Baseline v1 does not ground recommendations in FAISS ADR/runbook artifacts or parallel specialist checks."
        )

    def _render_specialist(
        self, workflow_id: str, role_hint: str, user_prompt: str, citations: str
    ) -> str:
        lower = user_prompt.lower()
        if workflow_id == "pr_review":
            if "architecture" in role_hint.lower():
                cache_note = (
                    "Relay Global Object ID & `@connection` normalization check triggered"
                    if "graphql" in lower or "cache" in lower or "feed" in lower
                    else "Boundary & interface coupling review completed"
                )
                return (
                    f"**[P1] Architecture & Coupling Findings** (Grounded in {citations})\n"
                    f"- **{cache_note}**: Enforce opaque cursor pagination (`first`/`after`) and isolate read-model hydration from transport resolvers.\n"
                    "- **[P2] Atomic UI Styling**: Avoid runtime CSS allocations in hot feed lists; extract static `stylex.create` tokens per StyleX guidelines."
                )
            if "performance" in role_hint.lower():
                return (
                    f"**[P0] Performance & Scalability Findings** (Grounded in {citations})\n"
                    "- **N+1 / Fan-out Risk**: Batch downstream lookups with DataLoader-style request coalescing and cap unbounded `topK` scans.\n"
                    "- **Tail-Latency Guard**: Keep P95 response budget `< 1500ms`; move non-critical enrichment off the synchronous critical path."
                )
            return (
                f"**[P1] Rollout & Operability Findings** (Grounded in {citations})\n"
                "- **Gatekeeper Canary**: Gate the new code path behind a `0% -> 10% -> 50% -> 100%` feature flag with automated rollback hooks.\n"
                "- **Verification**: Add deterministic unit tests for cache invalidation and fallback paths before enabling >10% traffic."
            )

        if workflow_id == "spec_rollout":
            if "ux" in role_hint.lower() or "product" in role_hint.lower():
                return (
                    f"**Product & UX Edge-Case Analysis** (Grounded in {citations})\n"
                    "- **Empty & Degraded States**: Provide deterministic zero-key fallback and explicit latency indicators during streaming interruptions.\n"
                    "- **Accessibility & Theme Parity**: Validate high-contrast StyleX design tokens across light/dark surfaces."
                )
            if "privacy" in role_hint.lower() or "responsible" in role_hint.lower():
                return (
                    f"**Privacy & Responsible AI Risk Assessment** (Grounded in {citations})\n"
                    "- **Pre/Post Safety Gate**: Enforce Llama Guard MLCommons S1–S14 checks and automated PII redaction prior to telemetry logging.\n"
                    "- **Auditability**: Persist immutable `RiskAuditCard` artifacts for compliance and bias review."
                )
            return (
                f"**Staged Rollout & Guardrail Metrics Plan** (Grounded in {citations})\n"
                "- **Stage 1 (1% Internal Dogfood)**: 24h bake; gate on `0` critical safety violations.\n"
                "- **Stage 2 (10% Canary) -> Stage 3 (50%) -> Stage 4 (100%)**: Auto-rollback if safety pass rate `< 95%` or P95 latency `> 1500ms`."
            )

        # incident_triage
        if "correlator" in role_hint.lower() or "telemetry" in role_hint.lower():
            return (
                f"**Log & Telemetry Correlation** (Grounded in {citations})\n"
                "- **Primary Hypothesis (Confidence 0.86)**: Downstream cache miss storm or unindexed query fan-out driving P95 saturation.\n"
                "- **Correlated Signal**: Latency knee aligns with recent config/traffic shift and elevated retry amplification."
            )
        if "mitigation" in role_hint.lower() or "rollback" in role_hint.lower():
            return (
                f"**Immediate Mitigation & Rollback Commands** (Grounded in {citations})\n"
                "- **Step 1 (T+0m)**: Shift Gatekeeper rollout allocation back to `0%` on `v2` (`triggerRollbackCheck`).\n"
                "- **Step 2 (T+2m)**: Enable circuit breaker / bounded concurrency cap and shed non-essential background enrichment."
            )
        return (
            f"**Postmortem & Follow-Up Action Items** (Grounded in {citations})\n"
            "- **Detection Gap**: Wire automated P95 SLO and safety-rate alerts directly to staged rollout kill-switch.\n"
            "- **Prevention**: Add load-shedding regression test to `packages/evals` and CI gate."
        )

    def _render_synthesizer(self, workflow_id: str, user_prompt: str, citations: str) -> str:
        header_map = {
            "pr_review": "Synthesized PR & Architecture Review",
            "spec_rollout": "Synthesized Product Spec Risk & Rollout Plan",
            "incident_triage": "Synthesized Incident Root-Cause & Mitigation Brief",
        }
        title = header_map.get(workflow_id, "Synthesized Engineering Report")
        focus = " ".join(user_prompt.split())[:120]
        return (
            f"## {title}\n"
            f"**Context Grounding:** {citations}\n"
            f"**Analyzed Input:** _{focus}_\n\n"
            "### Executive Summary & Prioritized Actions\n"
            "1. **Critical Path & Reliability (P0)**: Apply bounded batching, cursor pagination, and tail-latency SLO guards (`P95 < 1500ms`).\n"
            "2. **Responsible AI & Privacy Compliance (P1)**: Keep pre/post Llama Guard screening, PII redaction, and audit card generation enabled.\n"
            "3. **Gatekeeper Staged Rollout (P1)**: Roll out via `1% -> 10% -> 50% -> 100%` with automatic rollback on safety (`< 95%`) or latency regression.\n"
        )


class OpenAICompatibleLlamaProvider(LlamaProvider):
    """Async OpenAI-compatible client for Ollama, Llama Stack, Groq, or Together AI."""

    def __init__(
        self,
        *,
        base_url: str,
        api_key: str,
        model: str,
        timeout_s: float = 30.0,
    ) -> None:
        self.base_url = base_url.rstrip("/")
        self.api_key = api_key
        self.model = model
        self.timeout_s = timeout_s

    async def complete(
        self,
        *,
        system_prompt: str,
        user_prompt: str,
        workflow_id: str,
        role_hint: str,
        context_titles: list[str] | None = None,
    ) -> LlamaCompletion:
        headers = {"Content-Type": "application/json"}
        if self.api_key:
            headers["Authorization"] = f"Bearer {self.api_key}"

        payload = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "temperature": 0.2,
        }

        import time

        start = time.perf_counter()
        async with httpx.AsyncClient(timeout=self.timeout_s) as client:
            resp = await client.post(
                f"{self.base_url}/chat/completions",
                headers=headers,
                json=payload,
            )
            resp.raise_for_status()
            data = resp.json()

        elapsed_ms = round((time.perf_counter() - start) * 1000.0, 1)
        choice = data["choices"][0]["message"]["content"]
        usage = data.get("usage", {})
        prompt_tokens = int(usage.get("prompt_tokens", estimate_tokens(system_prompt + user_prompt)))
        completion_tokens = int(usage.get("completion_tokens", estimate_tokens(choice)))

        return LlamaCompletion(
            text=choice,
            prompt_tokens=prompt_tokens,
            completion_tokens=completion_tokens,
            latency_ms=elapsed_ms,
            model=self.model,
            mode="live",
        )


def get_llama_provider(settings: Settings) -> LlamaProvider:
    """Instantiate either DemoLlamaProvider or OpenAICompatibleLlamaProvider."""
    if settings.llamaflow_mode == "live":
        return OpenAICompatibleLlamaProvider(
            base_url=settings.llama_base_url,
            api_key=settings.llama_api_key,
            model=settings.llama_model,
        )
    return DemoLlamaProvider(model=f"{settings.llama_model} (demo)")
