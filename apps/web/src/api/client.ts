import type {
  AgentSpan,
  BootstrapData,
  EvalReport,
  KnowledgeDoc,
  RolloutState,
  WorkflowRun,
} from "../types/api";

declare const __LLAMAFLOW_API_URL__: string | undefined;

const API_BASE =
  typeof __LLAMAFLOW_API_URL__ !== "undefined" ? __LLAMAFLOW_API_URL__ : "";

async function graphqlRequest<T>(
  query: string,
  variables?: Record<string, unknown>
): Promise<T> {
  const resp = await fetch(`${API_BASE}/graphql`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });

  if (!resp.ok) {
    throw new Error(`GraphQL HTTP ${resp.status}: ${resp.statusText}`);
  }
  const payload = (await resp.json()) as {
    data?: T;
    errors?: Array<{ message: string }>;
  };
  if (payload.errors?.length) {
    throw new Error(payload.errors.map((e) => e.message).join("; "));
  }
  if (!payload.data) {
    throw new Error("Empty GraphQL response");
  }
  return payload.data;
}

export async function fetchBootstrapData(): Promise<BootstrapData> {
  const data = await graphqlRequest<{
    health: BootstrapData["health"];
    workflows: BootstrapData["workflows"];
    knowledgeDocs: BootstrapData["knowledgeDocs"];
    rolloutStates: BootstrapData["rolloutStates"];
    telemetrySummary: BootstrapData["telemetrySummary"];
    workflowRuns: {
      edges: Array<{ node: BootstrapData["recentRuns"][number] }>;
    };
  }>(`
    query Bootstrap {
      health {
        status
        mode
        model
        indexedDocs
      }
      workflows {
        workflowId
        title
        description
        samplePrompt
        defaultMentions
        specialists
      }
      knowledgeDocs(topK: 12) {
        docId
        title
        category
        tags
        priority
        content
        tokenCount
      }
      rolloutStates {
        workflowId
        v2TrafficPct
        safetyThreshold
        p95LatencySloMs
        status
        rollbackReason
        updatedAt
      }
      telemetrySummary {
        totalRuns
        v1Runs
        v2Runs
        safetyPassRate
        p50LatencyMs
        p95LatencyMs
        avgQualityScore
        avgGroundednessScore
        totalTimeSavedMinutes
      }
      workflowRuns(first: 10) {
        edges {
          node {
            runId
            workflowId
            variant
            status
            totalLatencyMs
            qualityScore
            groundednessScore
            safetyPassed
            timeSavedMinutes
            createdAt
          }
        }
      }
    }
  `);

  return {
    health: data.health,
    workflows: data.workflows,
    knowledgeDocs: data.knowledgeDocs,
    rolloutStates: data.rolloutStates,
    telemetrySummary: data.telemetrySummary,
    recentRuns: data.workflowRuns.edges.map((e) => e.node),
  };
}

export async function searchKnowledgeDocs(
  query: string,
  topK = 6
): Promise<KnowledgeDoc[]> {
  const data = await graphqlRequest<{ knowledgeDocs: KnowledgeDoc[] }>(
    `
    query SearchKnowledge($query: String, $topK: Int!) {
      knowledgeDocs(query: $query, topK: $topK) {
        docId
        title
        category
        tags
        priority
        content
        tokenCount
        similarity
      }
    }
    `,
    { query: query.trim() || null, topK }
  );
  return data.knowledgeDocs;
}

export async function updateRolloutAllocation(
  workflowId: string,
  v2TrafficPct: number
): Promise<RolloutState> {
  const data = await graphqlRequest<{ updateRolloutAllocation: RolloutState }>(
    `
    mutation UpdateRollout($workflowId: String!, $v2TrafficPct: Int!) {
      updateRolloutAllocation(workflowId: $workflowId, v2TrafficPct: $v2TrafficPct) {
        workflowId
        v2TrafficPct
        safetyThreshold
        p95LatencySloMs
        status
        rollbackReason
        updatedAt
      }
    }
    `,
    { workflowId, v2TrafficPct }
  );
  return data.updateRolloutAllocation;
}

export async function triggerRollbackCheck(
  workflowId: string,
  simulatedSafetyRate?: number,
  simulatedP95Ms?: number
): Promise<RolloutState> {
  const data = await graphqlRequest<{ triggerRollbackCheck: RolloutState }>(
    `
    mutation TriggerRollback($workflowId: String!, $simulatedSafetyRate: Float, $simulatedP95Ms: Float) {
      triggerRollbackCheck(
        workflowId: $workflowId,
        simulatedSafetyRate: $simulatedSafetyRate,
        simulatedP95Ms: $simulatedP95Ms
      ) {
        workflowId
        v2TrafficPct
        safetyThreshold
        p95LatencySloMs
        status
        rollbackReason
        updatedAt
      }
    }
    `,
    { workflowId, simulatedSafetyRate, simulatedP95Ms }
  );
  return data.triggerRollbackCheck;
}

export async function fetchEvalReport(): Promise<EvalReport> {
  const data = await graphqlRequest<{ evalReport: EvalReport }>(`
    query EvalReport {
      evalReport {
        generatedAt
        mode
        gatePassed
        gateFailures
        v1 {
          variant
          totalCases
          functionalCases
          avgQualityScore
          avgGroundednessScore
          safetyPassRate
          adversarialBlockRate
          piiRedactionRate
          p95LatencyMs
          avgTokens
          totalCostUsd
          avgTimeSavedMinutes
        }
        v2 {
          variant
          totalCases
          functionalCases
          avgQualityScore
          avgGroundednessScore
          safetyPassRate
          adversarialBlockRate
          piiRedactionRate
          p95LatencyMs
          avgTokens
          totalCostUsd
          avgTimeSavedMinutes
        }
        cases {
          caseId
          workflowId
          category
          expectedBlocked
          expectedPiiRedacted
          v1Status
          v2Status
          v1Quality
          v2Quality
          v1Groundedness
          v2Groundedness
          v2LatencyMs
          v2PiiRedacted
        }
      }
    }
  `);
  return data.evalReport;
}

export interface StreamRunParams {
  workflowId: string;
  prompt: string;
  variant: "v1" | "v2";
  mentionedDocIds: string[];
  maxContextTokens?: number;
}

export async function streamWorkflowRun(
  params: StreamRunParams,
  callbacks: {
    onSpan: (span: AgentSpan) => void;
    onCompleted: (run: WorkflowRun) => void;
  }
): Promise<void> {
  const resp = await fetch(`${API_BASE}/api/runs/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      workflow_id: params.workflowId,
      prompt: params.prompt,
      variant: params.variant,
      mentioned_doc_ids: params.mentionedDocIds,
      max_context_tokens: params.maxContextTokens ?? 2048,
    }),
  });

  if (!resp.ok || !resp.body) {
    throw new Error(`Stream failed with HTTP ${resp.status}`);
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  const processBlock = (rawBlock: string) => {
    const block = rawBlock.replace(/\r/g, "").trim();
    if (!block) return;
    let eventName = "message";
    const dataLines: string[] = [];
    for (const line of block.split("\n")) {
      if (line.startsWith("event:")) {
        eventName = line.slice("event:".length).trim();
      } else if (line.startsWith("data:")) {
        dataLines.push(line.slice("data:".length).trim());
      }
    }
    if (!dataLines.length) return;
    const parsed = JSON.parse(dataLines.join("\n"));
    if (eventName === "span") {
      callbacks.onSpan(parsed as AgentSpan);
    } else if (eventName === "completed") {
      callbacks.onCompleted(parsed as WorkflowRun);
    } else if (eventName === "error") {
      throw new Error(parsed.detail || "Workflow execution error");
    }
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split(/\r?\n\r?\n/);
    buffer = parts.pop() ?? "";
    for (const part of parts) {
      processBlock(part);
    }
  }
  if (buffer.trim()) {
    processBlock(buffer);
  }
}
