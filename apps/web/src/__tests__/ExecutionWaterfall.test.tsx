import { render, screen } from "@testing-library/react";
import { ExecutionWaterfall } from "../components/ExecutionWaterfall";
import type { AgentSpan, WorkflowRun } from "../types/api";

const SPANS: AgentSpan[] = [
  {
    span_id: "s1",
    stage: "context_retrieval",
    agent_name: "FAISS Context Retriever",
    status: "COMPLETED",
    started_at: "2026-12-07T00:00:00Z",
    latency_ms: 12.4,
    prompt_tokens: 20,
    completion_tokens: 140,
    output_markdown: "Retrieved 2 grounded artifacts.",
    citations: ["ADR-001"],
  },
  {
    span_id: "s2",
    stage: "specialist_agent",
    agent_name: "Performance & Scalability Agent",
    status: "COMPLETED",
    started_at: "2026-12-07T00:00:01Z",
    latency_ms: 185.0,
    prompt_tokens: 160,
    completion_tokens: 95,
    output_markdown: "Enforce DataLoader batching.",
    citations: ["ADR-001"],
  },
];

const RUN: WorkflowRun = {
  run_id: "run_abc123",
  workflow_id: "pr_review",
  variant: "v2",
  mode: "demo",
  status: "COMPLETED",
  prompt: "Review PR",
  sanitized_prompt: "Review PR",
  final_output: "## Synthesized PR & Architecture Review",
  total_latency_ms: 210.5,
  total_tokens: 415,
  estimated_cost_usd: 0.0002,
  quality_score: 0.94,
  groundedness_score: 0.91,
  safety_passed: true,
  time_saved_minutes: 28,
  token_budget: {
    max_tokens: 2048,
    prompt_tokens: 20,
    context_tokens: 140,
    remaining_tokens: 1888,
    utilization_pct: 7.8,
    included_chunks: [],
    dropped_chunks: [],
  },
  spans: SPANS,
  audit_card: {
    run_id: "run_abc123",
    workflow_id: "pr_review",
    created_at: "2026-12-07T00:00:02Z",
    overall_status: "PASSED",
    input_verdict: {
      stage: "input",
      passed: true,
      blocked: false,
      provider: "llama-guard-3",
      prompt_injection_detected: false,
      pii_detected: false,
      pii_types: [],
      redacted_text: "Review PR",
      groundedness_score: 1,
      bias_score: 0,
      hazards: [],
      summary: "Passed",
    },
    output_verdict: null,
    citations: ["ADR-001"],
    recommendations: ["Safe for rollout."],
  },
  created_at: "2026-12-07T00:00:02Z",
};

describe("ExecutionWaterfall", () => {
  it("renders empty state when no spans exist", () => {
    render(<ExecutionWaterfall spans={[]} activeRun={null} isRunning={false} />);
    expect(
      screen.getByText(/Run LlamaFlow Agent DAG/i)
    ).toBeInTheDocument();
  });

  it("renders streaming spans, KPIs, and synthesized output", () => {
    render(<ExecutionWaterfall spans={SPANS} activeRun={RUN} isRunning={false} />);
    expect(screen.getByText("FAISS Context Retriever")).toBeInTheDocument();
    expect(screen.getByText("Performance & Scalability Agent")).toBeInTheDocument();
    expect(screen.getByText("Quality 94%")).toBeInTheDocument();
    expect(screen.getByText(/Synthesized PR & Architecture Review/)).toBeInTheDocument();
  });
});
