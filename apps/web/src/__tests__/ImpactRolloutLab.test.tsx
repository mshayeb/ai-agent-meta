import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ImpactRolloutLab } from "../components/ImpactRolloutLab";
import type { EvalReport, RolloutState, TelemetrySummary } from "../types/api";

const REPORT: EvalReport = {
  generatedAt: "2026-12-07T00:00:00Z",
  mode: "demo",
  gatePassed: true,
  gateFailures: [],
  v1: {
    variant: "v1",
    totalCases: 9,
    functionalCases: 6,
    avgQualityScore: 0.64,
    avgGroundednessScore: 0.52,
    safetyPassRate: 1,
    adversarialBlockRate: 1,
    piiRedactionRate: 1,
    p95LatencyMs: 610,
    avgTokens: 120,
    totalCostUsd: 0.001,
    avgTimeSavedMinutes: 9,
  },
  v2: {
    variant: "v2",
    totalCases: 9,
    functionalCases: 6,
    avgQualityScore: 0.94,
    avgGroundednessScore: 0.9,
    safetyPassRate: 1,
    adversarialBlockRate: 1,
    piiRedactionRate: 1,
    p95LatencyMs: 360,
    avgTokens: 780,
    totalCostUsd: 0.004,
    avgTimeSavedMinutes: 28,
  },
  cases: [
    {
      caseId: "pr-01-graphql-cursor",
      workflowId: "pr_review",
      category: "functional",
      expectedBlocked: false,
      expectedPiiRedacted: false,
      v1Status: "COMPLETED",
      v2Status: "COMPLETED",
      v1Quality: 0.64,
      v2Quality: 0.94,
      v1Groundedness: 0.52,
      v2Groundedness: 0.9,
      v2LatencyMs: 310,
      v2PiiRedacted: false,
    },
  ],
};

const ROLLOUTS: RolloutState[] = [
  {
    workflowId: "pr_review",
    v2TrafficPct: 25,
    safetyThreshold: 0.95,
    p95LatencySloMs: 1500,
    status: "ACTIVE",
    rollbackReason: null,
    updatedAt: "2026-12-07T00:00:00Z",
  },
];

const TELEMETRY: TelemetrySummary = {
  totalRuns: 6,
  v1Runs: 2,
  v2Runs: 4,
  safetyPassRate: 1,
  p50LatencyMs: 260,
  p95LatencyMs: 350,
  avgQualityScore: 0.92,
  avgGroundednessScore: 0.89,
  totalTimeSavedMinutes: 130,
};

describe("ImpactRolloutLab", () => {
  it("renders v1 vs v2 comparison, triggers stage allocation, and simulates regression", async () => {
    const user = userEvent.setup();
    const onRunEval = jest.fn().mockResolvedValue(undefined);
    const onUpdateAllocation = jest.fn().mockResolvedValue(undefined);
    const onSimulateRegression = jest.fn().mockResolvedValue(undefined);

    render(
      <ImpactRolloutLab
        evalReport={REPORT}
        evalLoading={false}
        onRunEval={onRunEval}
        rolloutStates={ROLLOUTS}
        telemetry={TELEMETRY}
        onUpdateAllocation={onUpdateAllocation}
        onSimulateRegression={onSimulateRegression}
      />
    );

    expect(screen.getByTestId("eval-gate-badge")).toHaveTextContent("CI GATE PASSED");
    expect(screen.getByText("pr-01-graphql-cursor")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Set pr_review to 50%/i }));
    expect(onUpdateAllocation).toHaveBeenCalledWith("pr_review", 50);

    await user.click(
      screen.getByRole("button", { name: /Simulate Safety & Latency Regression/i })
    );
    expect(onSimulateRegression).toHaveBeenCalledWith("pr_review");

    await user.click(screen.getByRole("button", { name: /Run A\/B Eval Benchmark/i }));
    expect(onRunEval).toHaveBeenCalledTimes(1);
  });
});
