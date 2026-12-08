import { useCallback, useEffect, useState } from "react";
import * as stylex from "@stylexjs/stylex";
import {
  fetchBootstrapData,
  fetchEvalReport,
  searchKnowledgeDocs,
  streamWorkflowRun,
  triggerRollbackCheck,
  updateRolloutAllocation,
} from "./api/client";
import { ExecutionWaterfall } from "./components/ExecutionWaterfall";
import { HeaderBar, type ActiveTab } from "./components/HeaderBar";
import { ImpactRolloutLab } from "./components/ImpactRolloutLab";
import { KnowledgeAndHistoryView } from "./components/KnowledgeAndHistoryView";
import { LexicalPromptComposer } from "./components/LexicalPromptComposer";
import { SafetyAuditPanel } from "./components/SafetyAuditPanel";
import { colors, darkTheme, radii, space } from "./styles/tokens.stylex";
import type {
  AgentSpan,
  EvalReport,
  HealthStatus,
  KnowledgeDoc,
  RolloutState,
  TelemetrySummary,
  WorkflowDefinition,
  WorkflowRun,
  WorkflowRunSummary,
} from "./types/api";

const styles = stylex.create({
  root: {
    minHeight: "100vh",
    backgroundColor: colors.bgApp,
    color: colors.textPrimary,
    display: "flex",
    flexDirection: "column",
  },
  main: {
    maxWidth: "1360px",
    width: "100%",
    marginHorizontal: "auto",
    padding: space.xl,
    display: "flex",
    flexDirection: "column",
    gap: space.lg,
  },
  errorBanner: {
    padding: space.md,
    borderRadius: radii.md,
    backgroundColor: colors.dangerBg,
    color: colors.dangerText,
    fontSize: "13px",
    fontWeight: 600,
  },
  studioGrid: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1.45fr) minmax(300px, 1fr)",
    gap: space.lg,
    alignItems: "start",
  },
  leftCol: {
    display: "flex",
    flexDirection: "column",
    gap: space.lg,
  },
});

export function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>("studio");
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [workflows, setWorkflows] = useState<WorkflowDefinition[]>([]);
  const [knowledgeDocs, setKnowledgeDocs] = useState<KnowledgeDoc[]>([]);
  const [rolloutStates, setRolloutStates] = useState<RolloutState[]>([]);
  const [telemetry, setTelemetry] = useState<TelemetrySummary | null>(null);
  const [recentRuns, setRecentRuns] = useState<WorkflowRunSummary[]>([]);
  const [selectedWorkflowId, setSelectedWorkflowId] = useState("pr_review");
  const [promptText, setPromptText] = useState("");
  const [mentionedDocIds, setMentionedDocIds] = useState<string[]>([]);
  const [variant, setVariant] = useState<"v1" | "v2">("v2");
  const [isRunning, setIsRunning] = useState(false);
  const [spans, setSpans] = useState<AgentSpan[]>([]);
  const [activeRun, setActiveRun] = useState<WorkflowRun | null>(null);
  const [evalReport, setEvalReport] = useState<EvalReport | null>(null);
  const [evalLoading, setEvalLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadBootstrap = useCallback(async () => {
    try {
      const data = await fetchBootstrapData();
      setHealth(data.health);
      setWorkflows(data.workflows);
      setKnowledgeDocs(data.knowledgeDocs);
      setRolloutStates(data.rolloutStates);
      setTelemetry(data.telemetrySummary);
      setRecentRuns(data.recentRuns);
      setErrorMsg(null);

      if (data.workflows.length > 0 && !promptText) {
        const first = data.workflows[0];
        setSelectedWorkflowId(first.workflowId);
        setPromptText(first.samplePrompt);
        setMentionedDocIds(first.defaultMentions);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `Backend unavailable (${err.message}). Start API with: make dev-api`
          : "Failed to load LlamaFlow backend."
      );
    }
  }, [promptText]);

  useEffect(() => {
    void loadBootstrap();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectWorkflow = (workflowId: string) => {
    setSelectedWorkflowId(workflowId);
    const wf = workflows.find((w) => w.workflowId === workflowId);
    if (wf) {
      setPromptText(wf.samplePrompt);
      setMentionedDocIds(wf.defaultMentions);
    }
  };

  const handleToggleMention = (docId: string) => {
    setMentionedDocIds((prev) =>
      prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId]
    );
  };

  const handleRunWorkflow = async () => {
    setIsRunning(true);
    setSpans([]);
    setActiveRun(null);
    setErrorMsg(null);
    try {
      await streamWorkflowRun(
        {
          workflowId: selectedWorkflowId,
          prompt: promptText,
          variant,
          mentionedDocIds,
        },
        {
          onSpan: (span) => {
            setSpans((prev) => [...prev, span]);
          },
          onCompleted: (run) => {
            setActiveRun(run);
            setSpans(run.spans);
            void loadBootstrap();
          },
        }
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed while streaming agent DAG"
      );
    } finally {
      setIsRunning(false);
    }
  };

  const handleSearchDocs = async (query: string) => {
    const docs = await searchKnowledgeDocs(query, 6);
    setKnowledgeDocs(docs);
  };

  const handleUpdateAllocation = async (workflowId: string, pct: number) => {
    const updated = await updateRolloutAllocation(workflowId, pct);
    setRolloutStates((prev) =>
      prev.map((s) => (s.workflowId === workflowId ? updated : s))
    );
  };

  const handleSimulateRegression = async (workflowId: string) => {
    const updated = await triggerRollbackCheck(workflowId, 0.86, 2250.0);
    setRolloutStates((prev) =>
      prev.map((s) => (s.workflowId === workflowId ? updated : s))
    );
  };

  const handleRunEval = async () => {
    setEvalLoading(true);
    try {
      const report = await fetchEvalReport();
      setEvalReport(report);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to run A/B eval benchmark"
      );
    } finally {
      setEvalLoading(false);
    }
  };

  return (
    <div {...stylex.props(darkMode && darkTheme, styles.root)}>
      <HeaderBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        health={health}
        darkMode={darkMode}
        onToggleTheme={() => setDarkMode((d) => !d)}
      />

      <main {...stylex.props(styles.main)}>
        {errorMsg && (
          <div role="alert" {...stylex.props(styles.errorBanner)}>
            {errorMsg}
          </div>
        )}

        {activeTab === "studio" && (
          <div {...stylex.props(styles.studioGrid)}>
            <div {...stylex.props(styles.leftCol)}>
              <LexicalPromptComposer
                workflows={workflows}
                selectedWorkflowId={selectedWorkflowId}
                onSelectWorkflow={handleSelectWorkflow}
                knowledgeDocs={knowledgeDocs}
                mentionedDocIds={mentionedDocIds}
                onToggleMention={handleToggleMention}
                promptText={promptText}
                onPromptChange={setPromptText}
                variant={variant}
                onVariantChange={setVariant}
                isRunning={isRunning}
                onRun={handleRunWorkflow}
              />
              <ExecutionWaterfall
                spans={spans}
                activeRun={activeRun}
                isRunning={isRunning}
              />
            </div>

            <SafetyAuditPanel auditCard={activeRun?.audit_card ?? null} />
          </div>
        )}

        {activeTab === "rollout" && (
          <ImpactRolloutLab
            evalReport={evalReport}
            evalLoading={evalLoading}
            onRunEval={handleRunEval}
            rolloutStates={rolloutStates}
            telemetry={telemetry}
            onUpdateAllocation={handleUpdateAllocation}
            onSimulateRegression={handleSimulateRegression}
          />
        )}

        {activeTab === "knowledge" && (
          <KnowledgeAndHistoryView
            docs={knowledgeDocs}
            recentRuns={recentRuns}
            onSearchDocs={handleSearchDocs}
          />
        )}
      </main>
    </div>
  );
}

export default App;
