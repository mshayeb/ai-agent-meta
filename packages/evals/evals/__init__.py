"""LlamaFlow A/B Evaluation & Regression Gate package."""

from .dataset import BENCHMARK_CASES, BenchmarkCase
from .runner import (
    CaseEvalResult,
    EvalReport,
    EvalThresholds,
    VariantMetrics,
    render_markdown_report,
    run_ab_eval,
)

__all__ = [
    "BENCHMARK_CASES",
    "BenchmarkCase",
    "CaseEvalResult",
    "EvalReport",
    "EvalThresholds",
    "VariantMetrics",
    "render_markdown_report",
    "run_ab_eval",
]
