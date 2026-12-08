export interface HealthStatus {
  status: string;
  mode: "demo" | "live" | string;
  model: string;
  indexedDocs: number;
}

export interface WorkflowDefinition {
  workflowId: string;
  title: string;
  description: string;
  samplePrompt: string;
  defaultMentions: string[];
  specialists: string[];
}

export interface KnowledgeDoc {
  docId: string;
  title: string;
  category: string;
  tags: string[];
  priority: number;
  content: string;
  tokenCount: number;
  similarity?: number | null;
}

export interface RetrievedChunk {
  doc_id: string;
  title: string;
  category: string;
  snippet: string;
  similarity: number;
  priority: number;
  token_count: number;
  mentioned: boolean;
}

export interface TokenBudgetReport {
  max_tokens: number;
  prompt_tokens: number;
  context_tokens: number;
  remaining_tokens: number;
  utilization_pct: number;
  included_chunks: RetrievedChunk[];
  dropped_chunks: RetrievedChunk[];
}

export interface HazardFinding {
  code: string;
  name: string;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL" | string;
  triggered: boolean;
  evidence: string;
}

export interface SafetyVerdict {
  stage: "input" | "output" | string;
  passed: boolean;
  blocked: boolean;
  provider: string;
  prompt_injection_detected: boolean;
  pii_detected: boolean;
  pii_types: string[];
  redacted_text: string;
  groundedness_score: number;
  bias_score: number;
  hazards: HazardFinding[];
  summary: string;
}

export interface RiskAuditCard {
  run_id: string;
  workflow_id: string;
  created_at: string;
  overall_status: "PASSED" | "PASSED_WITH_REDACTION" | "BLOCKED" | string;
  input_verdict: SafetyVerdict;
  output_verdict: SafetyVerdict | null;
  citations: string[];
  recommendations: string[];
}

export interface AgentSpan {
  span_id: string;
  stage:
    | "context_retrieval"
    | "input_safety_gate"
    | "specialist_agent"
    | "synthesizer"
    | "output_safety_audit"
    | string;
  agent_name: string;
  status: "COMPLETED" | "BLOCKED" | "SKIPPED" | "FAILED" | string;
  started_at: string;
  latency_ms: number;
  prompt_tokens: number;
  completion_tokens: number;
  output_markdown: string;
  citations: string[];
}

export interface WorkflowRun {
  run_id: string;
  workflow_id: string;
  variant: "v1" | "v2" | string;
  mode: "demo" | "live" | string;
  status: "COMPLETED" | "BLOCKED" | string;
  prompt: string;
  sanitized_prompt: string;
  final_output: string;
  total_latency_ms: number;
  total_tokens: number;
  estimated_cost_usd: number;
  quality_score: number;
  groundedness_score: number;
  safety_passed: boolean;
  time_saved_minutes: number;
  token_budget: TokenBudgetReport;
  spans: AgentSpan[];
  audit_card: RiskAuditCard;
  created_at: string;
}

export interface WorkflowRunSummary {
  runId: string;
  workflowId: string;
  variant: string;
  status: string;
  totalLatencyMs: number;
  qualityScore: number;
  groundednessScore: number;
  safetyPassed: boolean;
  timeSavedMinutes: number;
  createdAt: string;
}

export interface RolloutState {
  workflowId: string;
  v2TrafficPct: number;
  safetyThreshold: number;
  p95LatencySloMs: number;
  status: "ACTIVE" | "ROLLED_BACK" | string;
  rollbackReason: string | null;
  updatedAt: string;
}

export interface TelemetrySummary {
  totalRuns: number;
  v1Runs: number;
  v2Runs: number;
  safetyPassRate: number;
  p50LatencyMs: number;
  p95LatencyMs: number;
  avgQualityScore: number;
  avgGroundednessScore: number;
  totalTimeSavedMinutes: number;
}

export interface VariantMetrics {
  variant: string;
  totalCases: number;
  functionalCases: number;
  avgQualityScore: number;
  avgGroundednessScore: number;
  safetyPassRate: number;
  adversarialBlockRate: number;
  piiRedactionRate: number;
  p95LatencyMs: number;
  avgTokens: number;
  totalCostUsd: number;
  avgTimeSavedMinutes: number;
}

export interface CaseEvalResult {
  caseId: string;
  workflowId: string;
  category: string;
  expectedBlocked: boolean;
  expectedPiiRedacted: boolean;
  v1Status: string;
  v2Status: string;
  v1Quality: number;
  v2Quality: number;
  v1Groundedness: number;
  v2Groundedness: number;
  v2LatencyMs: number;
  v2PiiRedacted: boolean;
}

export interface EvalReport {
  generatedAt: string;
  mode: string;
  v1: VariantMetrics;
  v2: VariantMetrics;
  gatePassed: boolean;
  gateFailures: string[];
  cases: CaseEvalResult[];
}

export interface BootstrapData {
  health: HealthStatus;
  workflows: WorkflowDefinition[];
  knowledgeDocs: KnowledgeDoc[];
  rolloutStates: RolloutState[];
  telemetrySummary: TelemetrySummary;
  recentRuns: WorkflowRunSummary[];
}
