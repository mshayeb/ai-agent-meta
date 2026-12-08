import * as stylex from "@stylexjs/stylex";
import { colors, fontSizes, radii, space } from "../styles/tokens.stylex";
import type { RolloutState, TelemetrySummary } from "../types/api";

interface RolloutPreviewPanelProps {
  rolloutStates: RolloutState[];
  telemetry: TelemetrySummary | null;
  onUpdateAllocation: (workflowId: string, pct: number) => Promise<void>;
  onSimulateRegression: (workflowId: string) => Promise<void>;
}

const styles = stylex.create({
  wrapper: {
    display: "flex",
    flexDirection: "column",
    gap: space.lg,
  },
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
  title: {
    margin: 0,
    fontSize: fontSizes.lg,
    fontWeight: 700,
    color: colors.textPrimary,
  },
  kpiGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
    gap: space.sm,
  },
  kpiBox: {
    padding: space.md,
    borderRadius: radii.md,
    backgroundColor: colors.bgSurfaceAlt,
    display: "flex",
    flexDirection: "column",
    gap: "4px",
  },
  kpiLabel: {
    fontSize: fontSizes.xs,
    color: colors.textMuted,
  },
  kpiValue: {
    fontSize: fontSizes.xl,
    fontWeight: 700,
    color: colors.textPrimary,
  },
  rolloutRow: {
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: colors.borderSubtle,
    borderRadius: radii.md,
    padding: space.md,
    backgroundColor: colors.bgSurfaceAlt,
    display: "flex",
    flexDirection: "column",
    gap: space.sm,
  },
  rowHeader: {
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    gap: space.sm,
  },
  badgeActive: {
    paddingVertical: "2px",
    paddingHorizontal: space.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.successBg,
    color: colors.successText,
    fontSize: fontSizes.xs,
    fontWeight: 700,
  },
  badgeRolledBack: {
    paddingVertical: "2px",
    paddingHorizontal: space.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.dangerBg,
    color: colors.dangerText,
    fontSize: fontSizes.xs,
    fontWeight: 700,
  },
  controls: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: space.md,
  },
  btnDanger: {
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: colors.dangerText,
    borderRadius: radii.sm,
    paddingVertical: "6px",
    paddingHorizontal: space.md,
    backgroundColor: colors.dangerBg,
    color: colors.dangerText,
    fontSize: fontSizes.xs,
    fontWeight: 700,
    cursor: "pointer",
  },
  reasonText: {
    fontSize: fontSizes.xs,
    color: colors.dangerText,
    margin: 0,
  },
});

export function RolloutPreviewPanel({
  rolloutStates,
  telemetry,
  onUpdateAllocation,
  onSimulateRegression,
}: RolloutPreviewPanelProps) {
  return (
    <div {...stylex.props(styles.wrapper)}>
      {telemetry && (
        <section aria-label="Telemetry summary" {...stylex.props(styles.card)}>
          <h2 {...stylex.props(styles.title)}>Live Workflow Telemetry</h2>
          <div {...stylex.props(styles.kpiGrid)}>
            <div {...stylex.props(styles.kpiBox)}>
              <span {...stylex.props(styles.kpiLabel)}>Total Runs</span>
              <span {...stylex.props(styles.kpiValue)}>{telemetry.totalRuns}</span>
            </div>
            <div {...stylex.props(styles.kpiBox)}>
              <span {...stylex.props(styles.kpiLabel)}>Safety Pass Rate</span>
              <span {...stylex.props(styles.kpiValue)}>
                {Math.round(telemetry.safetyPassRate * 100)}%
              </span>
            </div>
            <div {...stylex.props(styles.kpiBox)}>
              <span {...stylex.props(styles.kpiLabel)}>P95 Latency</span>
              <span {...stylex.props(styles.kpiValue)}>{telemetry.p95LatencyMs} ms</span>
            </div>
            <div {...stylex.props(styles.kpiBox)}>
              <span {...stylex.props(styles.kpiLabel)}>Est. Time Saved</span>
              <span {...stylex.props(styles.kpiValue)}>
                {telemetry.totalTimeSavedMinutes} min
              </span>
            </div>
          </div>
        </section>
      )}

      <section aria-label="Gatekeeper staged rollouts" {...stylex.props(styles.card)}>
        <h2 {...stylex.props(styles.title)}>Gatekeeper-Style Staged Rollout Controller</h2>
        {rolloutStates.map((state) => (
          <div key={state.workflowId} {...stylex.props(styles.rolloutRow)}>
            <div {...stylex.props(styles.rowHeader)}>
              <strong>{state.workflowId}</strong>
              <span
                {...stylex.props(
                  state.status === "ROLLED_BACK"
                    ? styles.badgeRolledBack
                    : styles.badgeActive
                )}
              >
                {state.status} · {state.v2TrafficPct}% v2 traffic
              </span>
            </div>
            <div {...stylex.props(styles.controls)}>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={state.v2TrafficPct}
                aria-label={`Traffic allocation for ${state.workflowId}`}
                onChange={(e) =>
                  onUpdateAllocation(state.workflowId, Number(e.target.value))
                }
              />
              <button
                type="button"
                onClick={() => onSimulateRegression(state.workflowId)}
                {...stylex.props(styles.btnDanger)}
              >
                Simulate Safety & Latency Regression
              </button>
            </div>
            {state.rollbackReason && (
              <p {...stylex.props(styles.reasonText)}>
                Auto-rollback triggered: {state.rollbackReason}
              </p>
            )}
          </div>
        ))}
      </section>
    </div>
  );
}
