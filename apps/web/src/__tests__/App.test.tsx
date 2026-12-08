import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../App";
import * as client from "../api/client";
import type { BootstrapData } from "../types/api";

jest.mock("../api/client");

const MOCK_BOOTSTRAP: BootstrapData = {
  health: {
    status: "ok",
    mode: "demo",
    model: "llama-3.3-70b-instruct",
    indexedDocs: 6,
  },
  workflows: [
    {
      workflowId: "pr_review",
      title: "PR & Architecture Review",
      description: "Audit PRs",
      samplePrompt: "Review PR #482 with GraphQL offset pagination.",
      defaultMentions: ["adr-001-graphql-relay-caching"],
      specialists: ["Architecture", "Performance", "Rollout"],
    },
  ],
  knowledgeDocs: [
    {
      docId: "adr-001-graphql-relay-caching",
      title: "ADR-001: GraphQL Relay",
      category: "architecture",
      tags: ["graphql"],
      priority: 1.25,
      content: "Relay pagination",
      tokenCount: 110,
    },
  ],
  rolloutStates: [
    {
      workflowId: "pr_review",
      v2TrafficPct: 25,
      safetyThreshold: 0.95,
      p95LatencySloMs: 1500,
      status: "ACTIVE",
      rollbackReason: null,
      updatedAt: "2026-12-07T00:00:00Z",
    },
  ],
  telemetrySummary: {
    totalRuns: 4,
    v1Runs: 1,
    v2Runs: 3,
    safetyPassRate: 1,
    p50LatencyMs: 240,
    p95LatencyMs: 320,
    avgQualityScore: 0.93,
    avgGroundednessScore: 0.89,
    totalTimeSavedMinutes: 93,
  },
  recentRuns: [],
};

describe("App", () => {
  beforeEach(() => {
    jest.mocked(client.fetchBootstrapData).mockResolvedValue(MOCK_BOOTSTRAP);
  });

  it("loads bootstrap data and switches tabs across Studio, Rollout, and Knowledge", async () => {
    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId("mode-badge")).toHaveTextContent(
        "Demo Mode · llama-3.3-70b-instruct"
      );
    });

    await user.click(screen.getByRole("button", { name: "Impact & Rollout Lab" }));
    expect(
      screen.getByText("Gatekeeper-Style Staged Rollout Controller")
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Knowledge & Safety" }));
    expect(screen.getByText("FAISS Vector Knowledge Base")).toBeInTheDocument();
  });
});
