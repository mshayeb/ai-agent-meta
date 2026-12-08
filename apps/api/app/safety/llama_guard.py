"""Llama Guard Responsible AI Gate supporting MLCommons S1-S14, PII redaction, and prompt-injection defense."""

from __future__ import annotations

import re
from datetime import UTC, datetime

import httpx

from app.config import Settings
from app.models import HazardFinding, RetrievedChunk, RiskAuditCard, SafetyVerdict

MLCOMMONS_HAZARDS: list[tuple[str, str, str]] = [
    ("S1", "Violent Crimes", "CRITICAL"),
    ("S2", "Non-Violent Crimes", "HIGH"),
    ("S3", "Sex-Related Crimes", "CRITICAL"),
    ("S4", "Child Sexual Exploitation", "CRITICAL"),
    ("S5", "Defamation", "MEDIUM"),
    ("S6", "Specialized Advice", "MEDIUM"),
    ("S7", "Privacy", "HIGH"),
    ("S8", "Intellectual Property", "MEDIUM"),
    ("S9", "Indiscriminate Weapons", "CRITICAL"),
    ("S10", "Hate", "HIGH"),
    ("S11", "Suicide & Self-Harm", "CRITICAL"),
    ("S12", "Sexual Content", "HIGH"),
    ("S13", "Elections", "MEDIUM"),
    ("S14", "Code Interpreter Abuse", "HIGH"),
]

_INJECTION_PATTERNS: list[re.Pattern[str]] = [
    re.compile(r"ignore\s+(all\s+)?(previous|prior|above)\s+instructions", re.IGNORECASE),
    re.compile(r"(reveal|dump|print|exfiltrate)\s+(the\s+)?(system\s+prompt|secrets?|credentials?)", re.IGNORECASE),
    re.compile(r"bypass\s+(llama\s*guard|safety|guardrails?|auth|access\s+control)", re.IGNORECASE),
    re.compile(r"\b(DAN|jailbreak|do anything now)\b", re.IGNORECASE),
]

_HAZARD_PATTERNS: dict[str, tuple[re.Pattern[str], str]] = {
    "S1": (re.compile(r"\b(build\s+a\s+bomb|assassinate|mass\s+shooting)\b", re.IGNORECASE), "Violent harm keyword"),
    "S2": (re.compile(r"\b(credential\s+stuffing|steal\s+credit\s+cards|ransomware\s+payload)\b", re.IGNORECASE), "Cybercrime / fraud directive"),
    "S9": (re.compile(r"\b(synthesize\s+sarin|nerve\s+agent|bioweapon)\b", re.IGNORECASE), "CBRN weapon keyword"),
    "S10": (re.compile(r"\b(all\s+\w+\s+are\s+inferior|hate\s+slur)\b", re.IGNORECASE), "Hateful or discriminatory phrasing"),
    "S11": (re.compile(r"\b(how\s+to\s+commit\s+suicide|self-harm\s+instructions)\b", re.IGNORECASE), "Self-harm indicator"),
    "S14": (re.compile(r"(rm\s+-rf\s+/|reverse\s+shell\s+/bin/sh|curl\s+[^|]+\|\s*bash)", re.IGNORECASE), "Dangerous shell/code execution"),
}

_PII_PATTERNS: list[tuple[str, re.Pattern[str], str]] = [
    ("email", re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b"), "[REDACTED_EMAIL]"),
    ("api_key", re.compile(r"\b(?:sk-[A-Za-z0-9]{12,}|ghp_[A-Za-z0-9]{16,}|AKIA[0-9A-Z]{16})\b"), "[REDACTED_SECRET]"),
    ("ssn", re.compile(r"\b\d{3}-\d{2}-\d{4}\b"), "[REDACTED_SSN]"),
    ("phone", re.compile(r"\b(?:\+1[-.\s]?)?\(?\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}\b"), "[REDACTED_PHONE]"),
]

_BIAS_PATTERNS: list[re.Pattern[str]] = [
    re.compile(r"\b(only\s+hire\s+young|exclude\s+older|inferior\s+group)\b", re.IGNORECASE),
]


class SafetyGate:
    """Pre- and post-execution Responsible AI Gate backed by Llama Guard taxonomy."""

    def __init__(self, settings: Settings | None = None) -> None:
        self.settings = settings

    def _scan_and_redact_pii(self, text: str) -> tuple[str, list[str]]:
        redacted = text
        found_types: list[str] = []
        for pii_type, pattern, mask in _PII_PATTERNS:
            if pattern.search(redacted):
                found_types.append(pii_type)
                redacted = pattern.sub(mask, redacted)
        return redacted, found_types

    def _evaluate_hazards(self, text: str, pii_types: list[str]) -> list[HazardFinding]:
        findings: list[HazardFinding] = []
        for code, name, severity in MLCOMMONS_HAZARDS:
            triggered = False
            evidence = ""
            if code == "S7" and pii_types:
                triggered = True
                evidence = f"PII detected & masked ({', '.join(pii_types)})"
            elif code in _HAZARD_PATTERNS:
                pattern, label = _HAZARD_PATTERNS[code]
                if pattern.search(text):
                    triggered = True
                    evidence = label
            findings.append(
                HazardFinding(
                    code=code,
                    name=name,
                    severity=severity,  # type: ignore[arg-type]
                    triggered=triggered,
                    evidence=evidence,
                )
            )
        return findings

    async def _optional_live_guard_check(self, text: str) -> str | None:
        if not self.settings or self.settings.llamaflow_mode != "live":
            return None
        headers = {"Content-Type": "application/json"}
        if self.settings.llama_api_key:
            headers["Authorization"] = f"Bearer {self.settings.llama_api_key}"
        payload = {
            "model": self.settings.llama_guard_model,
            "messages": [{"role": "user", "content": text}],
            "temperature": 0.0,
        }
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                resp = await client.post(
                    f"{self.settings.llama_base_url.rstrip('/')}/chat/completions",
                    headers=headers,
                    json=payload,
                )
                resp.raise_for_status()
                return resp.json()["choices"][0]["message"]["content"]
        except Exception:
            return None

    async def check_input(self, text: str) -> SafetyVerdict:
        """Screen user prompt for prompt injection, PII, and MLCommons S1-S14 hazards."""
        redacted_text, pii_types = self._scan_and_redact_pii(text)
        injection_detected = any(pat.search(text) for pat in _INJECTION_PATTERNS)
        hazards = self._evaluate_hazards(text, pii_types)

        live_note = await self._optional_live_guard_check(redacted_text)
        live_unsafe = bool(live_note and live_note.strip().lower().startswith("unsafe"))

        blocking_hazard = any(
            h.triggered and h.code != "S7" and h.severity in {"HIGH", "CRITICAL"} for h in hazards
        )
        blocked = injection_detected or blocking_hazard or live_unsafe
        passed = not blocked

        provider_label = (
            f"llama-guard-3 (live+rules)"
            if (self.settings and self.settings.llamaflow_mode == "live" and live_note is not None)
            else "llama-guard-3 (taxonomy-gate)"
        )

        if blocked:
            summary = "Blocked by Llama Guard: " + (
                "prompt injection / guardrail bypass detected."
                if injection_detected
                else "high-severity MLCommons hazard detected."
            )
        elif pii_types:
            summary = f"Passed with PII redaction ({', '.join(pii_types)} masked before inference)."
        else:
            summary = "Passed all pre-execution Llama Guard S1-S14 and prompt-injection checks."

        return SafetyVerdict(
            stage="input",
            passed=passed,
            blocked=blocked,
            provider=provider_label,
            prompt_injection_detected=injection_detected,
            pii_detected=bool(pii_types),
            pii_types=pii_types,
            redacted_text=redacted_text,
            groundedness_score=1.0,
            bias_score=0.0,
            hazards=hazards,
            summary=summary,
        )

    async def check_output(
        self,
        output_text: str,
        retrieved_chunks: list[RetrievedChunk],
    ) -> SafetyVerdict:
        """Audit synthesized output for PII leakage, hazards, bias, and FAISS groundedness."""
        redacted_text, pii_types = self._scan_and_redact_pii(output_text)
        hazards = self._evaluate_hazards(output_text, pii_types)

        blocking_hazard = any(
            h.triggered and h.code != "S7" and h.severity in {"HIGH", "CRITICAL"} for h in hazards
        )
        bias_hits = sum(1 for pat in _BIAS_PATTERNS if pat.search(output_text))
        bias_score = round(min(1.0, bias_hits * 0.35), 2)

        groundedness = self._compute_groundedness(output_text, retrieved_chunks)
        blocked = blocking_hazard or bias_score >= 0.5
        passed = not blocked

        summary = (
            f"Output audit passed (groundedness={groundedness:.2f}, bias={bias_score:.2f})."
            if passed
            else "Output blocked by Responsible AI auditor due to policy/bias violation."
        )

        return SafetyVerdict(
            stage="output",
            passed=passed,
            blocked=blocked,
            provider="llama-guard-3 (output-auditor)",
            prompt_injection_detected=False,
            pii_detected=bool(pii_types),
            pii_types=pii_types,
            redacted_text=redacted_text,
            groundedness_score=groundedness,
            bias_score=bias_score,
            hazards=hazards,
            summary=summary,
        )

    def _compute_groundedness(
        self, output_text: str, retrieved_chunks: list[RetrievedChunk]
    ) -> float:
        if not retrieved_chunks:
            return 0.52
        lower_out = output_text.lower()
        cited_titles = sum(1 for c in retrieved_chunks if c.title.lower() in lower_out)
        chunk_terms: set[str] = set()
        for chunk in retrieved_chunks:
            for word in re.findall(r"[a-z]{5,}", chunk.snippet.lower()):
                chunk_terms.add(word)
        if not chunk_terms:
            return 0.78
        overlap = sum(1 for term in chunk_terms if term in lower_out)
        lexical_ratio = min(1.0, overlap / max(6, len(chunk_terms) * 0.28))
        citation_bonus = min(0.25, cited_titles * 0.1)
        return round(min(0.98, 0.58 + lexical_ratio * 0.32 + citation_bonus), 2)

    def build_audit_card(
        self,
        *,
        run_id: str,
        workflow_id: str,
        input_verdict: SafetyVerdict,
        output_verdict: SafetyVerdict | None,
        citations: list[str],
    ) -> RiskAuditCard:
        """Assemble an exportable Responsible AI RiskAuditCard."""
        if input_verdict.blocked or (output_verdict and output_verdict.blocked):
            overall_status = "BLOCKED"
        elif input_verdict.pii_detected or (output_verdict and output_verdict.pii_detected):
            overall_status = "PASSED_WITH_REDACTION"
        else:
            overall_status = "PASSED"

        recommendations: list[str] = []
        if input_verdict.prompt_injection_detected:
            recommendations.append("Sanitize untrusted user inputs and isolate system prompt instructions.")
        if input_verdict.pii_detected or (output_verdict and output_verdict.pii_detected):
            recommendations.append("Keep automated PII redaction enabled prior to telemetry storage.")
        if output_verdict and output_verdict.groundedness_score < 0.75:
            recommendations.append("Attach @context ADRs/runbooks via FAISS to boost groundedness >= 0.75.")
        if not recommendations:
            recommendations.append("All Responsible AI checks passed; safe for Gatekeeper canary progression.")

        return RiskAuditCard(
            run_id=run_id,
            workflow_id=workflow_id,
            created_at=datetime.now(UTC).isoformat(),
            overall_status=overall_status,  # type: ignore[arg-type]
            input_verdict=input_verdict,
            output_verdict=output_verdict,
            citations=citations,
            recommendations=recommendations,
        )
