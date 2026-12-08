"""CLI entrypoint for LlamaFlow A/B benchmark & CI regression gate."""

from __future__ import annotations

import asyncio
import sys
from pathlib import Path

from .runner import render_markdown_report, run_ab_eval


def main() -> int:
    report = asyncio.run(run_ab_eval())
    reports_dir = Path(__file__).resolve().parent.parent / "reports"
    reports_dir.mkdir(parents=True, exist_ok=True)

    (reports_dir / "latest.json").write_text(
        report.model_dump_json(indent=2), encoding="utf-8"
    )
    md = render_markdown_report(report)
    (reports_dir / "latest.md").write_text(md, encoding="utf-8")

    print(md)
    return 0 if report.gate_passed else 1


if __name__ == "__main__":
    sys.exit(main())
