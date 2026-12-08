"""Token estimation and priority-aware context window budgeter."""

from __future__ import annotations

import math

from app.models import RetrievedChunk, TokenBudgetReport


def estimate_tokens(text: str) -> int:
    """Estimate token count deterministically (~4 chars per token, minimum 1 for non-empty)."""
    stripped = text.strip()
    if not stripped:
        return 0
    return max(1, math.ceil(len(stripped) / 4))


class TokenBudgeter:
    """Packs FAISS-retrieved chunks into a bounded context window with priority awareness."""

    def __init__(self, default_max_tokens: int = 2048) -> None:
        self.default_max_tokens = default_max_tokens

    def build_budget(
        self,
        *,
        prompt: str,
        candidates: list[RetrievedChunk],
        max_tokens: int | None = None,
        mentioned_doc_ids: list[str] | None = None,
    ) -> TokenBudgetReport:
        budget_limit = max_tokens or self.default_max_tokens
        prompt_tokens = estimate_tokens(prompt)
        mention_set = set(mentioned_doc_ids or [])

        # Sort mentioned chunks first, then by (similarity * priority)
        ordered = sorted(
            candidates,
            key=lambda c: (
                1 if (c.mentioned or c.doc_id in mention_set) else 0,
                round(c.similarity * c.priority, 4),
            ),
            reverse=True,
        )

        included: list[RetrievedChunk] = []
        dropped: list[RetrievedChunk] = []
        used_context = 0
        available_for_context = max(0, budget_limit - prompt_tokens)

        for chunk in ordered:
            is_mentioned = chunk.mentioned or (chunk.doc_id in mention_set)
            tagged = chunk.model_copy(update={"mentioned": is_mentioned})
            if used_context + tagged.token_count <= available_for_context:
                included.append(tagged)
                used_context += tagged.token_count
            else:
                dropped.append(tagged)

        total_used = prompt_tokens + used_context
        remaining = max(0, budget_limit - total_used)
        utilization = round(min(100.0, (total_used / max(1, budget_limit)) * 100.0), 1)

        return TokenBudgetReport(
            max_tokens=budget_limit,
            prompt_tokens=prompt_tokens,
            context_tokens=used_context,
            remaining_tokens=remaining,
            utilization_pct=utilization,
            included_chunks=included,
            dropped_chunks=dropped,
        )
