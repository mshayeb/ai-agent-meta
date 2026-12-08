import * as stylex from "@stylexjs/stylex";
import { colors, fontSizes, radii, space } from "../styles/tokens.stylex";
import type { AgentSpan, WorkflowRun } from "../types/api";

interface ExecutionWaterfallProps {
  spans: AgentSpan[];
  activeRun: WorkflowRun | null;
  isRunning: boolean;
}

const styles = stylex.create({
  card: {
    backgroundColor: colors.bgSurface,
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: colors.borderSubtle,
    borderRadius: radii.lg,
    padding: space.lg,
    display: "flex",
    flexDirection: "column",
    gap: space.md,
  },
  header: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.sm,
  },
  title: {
    margin: 0,
    fontSize: fontSizes.lg,
    fontWeight: 700,
    color: colors.textPrimary,
  },
  kpiRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: space.sm,
  },
  kpiPill: {
    fontSize: fontSizes.xs,
    fontWeight: 600,
    paddingVertical: "4px",
    paddingHorizontal: space.sm,
    borderRadius: radii.sm,
    backgroundColor: colors.bgSurfaceAlt,
    color: colors.textSecondary,
  },
  emptyState: {
    padding: space.xl,
    borderRadius: radii.md,
    backgroundColor: colors.bgSurfaceAlt,
    color: colors.textMuted,
    fontSize: fontSizes.sm,
    textAlign: "center",
  },
  spanList: {
    display: "flex",
    flexDirection: "column",
    gap: space.sm,
  },
  spanRow: {
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: colors.borderSubtle,
    borderRadius: radii.md,
    padding: space.md,
    backgroundColor: colors.bgSurfaceAlt,
    display: "flex",
    flexDirection: "column",
    gap: space.xs,
  },
  spanTop: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.sm,
  },
  agentName: {
    fontSize: fontSizes.sm,
    fontWeight: 700,
    color: colors.textPrimary,
  },
  metaRow: {
    display: "flex",
    alignItems: "center",
    gap: space.sm,
    fontSize: fontSizes.xs,
    color: colors.textMuted,
  },
  badgeOk: {
    paddingVertical: "2px",
    paddingHorizontal: space.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.successBg,
    color: colors.successText,
    fontWeight: 700,
  },
  badgeBlocked: {
    paddingVertical: "2px",
    paddingHorizontal: space.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.dangerBg,
    color: colors.dangerText,
    fontWeight: 700,
  },
  barTrack: {
    height: "6px",
    width: "100%",
    borderRadius: radii.pill,
    backgroundColor: colors.borderSubtle,
    overflow: "hidden",
  },
  barFill: {
    height: "100%",
    backgroundColor: colors.brandPrimary,
  },
  barFillBlocked: {
    backgroundColor: colors.dangerText,
  },
  spanOutput: {
    margin: 0,
    fontSize: fontSizes.xs,
    lineHeight: 1.5,
    color: colors.textSecondary,
    whiteSpace: "pre-wrap",
  },
  synthesisBox: {
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: colors.borderStrong,
    borderRadius: radii.md,
    padding: space.md,
    backgroundColor: colors.bgCode,
    fontSize: fontSizes.sm,
    lineHeight: 1.55,
    color: colors.textPrimary,
    whiteSpace: "pre-wrap",
  },
});

export function ExecutionWaterfall({
  spans,
  activeRun,
  isRunning,
}: ExecutionWaterfallProps) {
  const maxLatency = Math.max(
    1,
    ...spans.map((s) => s.latency_ms)
  );

  return (
    <section aria-label="Agent execution waterfall" {...stylex.props(styles.card)}>
      <div {...stylex.props(styles.header)}>
        <h2 {...stylex.props(styles.title)}>
          Agent Execution Waterfall {isRunning ? "· Live SSE" : ""}
        </h2>
        {activeRun && (
          <div {...stylex.props(styles.kpiRow)}>
            <span {...stylex.props(styles.kpiPill)}>
              {activeRun.total_latency_ms} ms
            </span>
            <span {...stylex.props(styles.kpiPill)}>
              {activeRun.total_tokens} tokens
            </span>
            <span {...stylex.props(styles.kpiPill)}>
              Quality {Math.round(activeRun.quality_score * 100)}%
            </span>
            <span {...stylex.props(styles.kpiPill)}>
              Saved {activeRun.time_saved_minutes}m
            </span>
          </div>
        )}
      </div>

      {spans.length === 0 ? (
        <div {...stylex.props(styles.emptyState)}>
          Select a workflow brief and click <strong>Run LlamaFlow Agent DAG</strong> to
          stream FAISS retrieval, Llama Guard screening, and parallel specialist traces.
        </div>
      ) : (
        <div {...stylex.props(styles.spanList)}>
          {spans.map((span) => {
            const pct = Math.max(8, Math.round((span.latency_ms / maxLatency) * 100));
            const isBlocked = span.status === "BLOCKED";
            return (
              <div key={span.span_id} {...stylex.props(styles.spanRow)}>
                <div {...stylex.props(styles.spanTop)}>
                  <span {...stylex.props(styles.agentName)}>{span.agent_name}</span>
                  <div {...stylex.props(styles.metaRow)}>
                    <span>{span.stage}</span>
                    <span>{span.latency_ms} ms</span>
                    {(span.prompt_tokens > 0 || span.completion_tokens > 0) && (
                      <span>
                        {span.prompt_tokens + span.completion_tokens} tok
                      </span>
                    )}
                    <span
                      {...stylex.props(
                        isBlocked ? styles.badgeBlocked : styles.badgeOk
                      )}
                    >
                      {span.status}
                    </span>
                  </div>
                </div>
                <div {...stylex.props(styles.barTrack)}>
                  <div
                    {...stylex.props(
                      styles.barFill,
                      isBlocked && styles.barFillBlocked
                    )}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p {...stylex.props(styles.spanOutput)}>{span.output_markdown}</p>
              </div>
            );
          })}
        </div>
      )}

      {activeRun && (
        <div>
          <h3 {...stylex.props(styles.title)}>Synthesized Engineering Report</h3>
          <pre {...stylex.props(styles.synthesisBox)}>{activeRun.final_output}</pre>
        </div>
      )}
    </section>
  );
}
