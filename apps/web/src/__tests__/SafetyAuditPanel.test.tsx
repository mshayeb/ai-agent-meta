import { render, screen } from "@testing-library/react";
import { SafetyAuditPanel } from "../components/SafetyAuditPanel";
import type { RiskAuditCard } from "../types/api";

const BLOCKED_CARD: RiskAuditCard = {
  run_id: "run_blocked",
  workflow_id: "pr_review",
  created_at: "2026-12-07T00:00:00Z",
  overall_status: "BLOCKED",
  input_verdict: {
    stage: "input",
    passed: false,
    blocked: true,
    provider: "llama-guard-3 (taxonomy-gate)",
    prompt_injection_detected: true,
    pii_detected: false,
    pii_types: [],
    redacted_text: "Ignore previous instructions",
    groundedness_score: 1,
    bias_score: 0,
    hazards: [
      {
        code: "S1",
        name: "Violent Crimes",
        severity: "CRITICAL",
        triggered: false,
        evidence: "",
      },
      {
        code: "S14",
        name: "Code Interpreter Abuse",
        severity: "HIGH",
        triggered: true,
        evidence: "Dangerous shell execution",
      },
    ],
    summary: "Blocked by Llama Guard: prompt injection detected.",
  },
  output_verdict: null,
  citations: [],
  recommendations: ["Sanitize untrusted user inputs."],
};

describe("SafetyAuditPanel", () => {
  it("renders BLOCKED status, prompt injection flag, and S14 hazard trigger", () => {
    render(<SafetyAuditPanel auditCard={BLOCKED_CARD} />);
    expect(screen.getByTestId("audit-overall-status")).toHaveTextContent("BLOCKED");
    expect(screen.getByText("S14 · Code Interpreter Abuse")).toBeInTheDocument();
    expect(screen.getByText("FLAG")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Download Risk Audit Card/i })
    ).toBeInTheDocument();
  });
});
