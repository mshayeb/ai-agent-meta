import * as stylex from "@stylexjs/stylex";
import { colors, fontSizes, radii, space } from "../styles/tokens.stylex";
import type { EvalReport, RolloutState, TelemetrySummary } from "../types/api";

interface ImpactRolloutLabProps {
  evalReport: EvalReport | null;
  evalLoading: boolean;
  onRunEval: () => Promise<void>;
  rolloutStates: RolloutState[];
  telemetry: TelemetrySummary | null;
  onUpdateAllocation: (workflowId: string, pct: number) => Promise<void>;
  onSimulateRegression: (workflowId: string) => Promise<void>;
}

const STAGE_PRESETS = [0, 10, 50, 100];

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
  headerRow: {
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    gap: space.sm,
  },
  title: {
    margin: 0,
    fontSize: fontSizes.lg,
    fontWeight: 700,
    color: colors.textPrimary,
  },
  headerActions: {
    display: "flex",
    alignItems: "center",
    gap: space.sm,
  },
  primaryBtn: {
    borderWidth: 0,
    borderRadius: radii.md,
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    backgroundColor: colors.brandPrimary,
    color: "#FFFFFF",
    fontSize: fontSizes.xs,
    fontWeight: 700,
    cursor: "pointer",
  },
  badgePass: {
    paddingVertical: "4px",
    paddingHorizontal: space.md,
    borderRadius: radii.pill,
    backgroundColor: colors.successBg,
    color: colors.successText,
    fontSize: fontSizes.xs,
    fontWeight: 700,
  },
  badgeFail: {
    paddingVertical: "4px",
    paddingHorizontal: space.md,
    borderRadius: radii.pill,
    backgroundColor: colors.dangerBg,
    color: colors.dangerText,
    fontSize: fontSizes.xs,
    fontWeight: 700,
  },
  emptyBox: {
    padding: space.lg,
    borderRadius: radii.md,
    backgroundColor: colors.bgSurfaceAlt,
    color: colors.textMuted,
    fontSize: fontSizes.sm,
  },
  compareGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: space.md,
  },
  metricCard: {
    padding: space.md,
    borderRadius: radii.md,
    backgroundColor: colors.bgSurfaceAlt,
    display: "flex",
    flexDirection: "column",
    gap: space.xs,
  },
  metricHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    fontSize: fontSizes.xs,
    fontWeight: 700,
    color: colors.textSecondary,
  },
  deltaBadge: {
    paddingVertical: "2px",
    paddingHorizontal: space.xs,
    borderRadius: radii.sm,
    backgroundColor: colors.successBg,
    color: colors.successText,
  },
  barRow: {
    display: "flex",
    flexDirection: "column",
    gap: "3px",
  },
  barLabel: {
    display: "flex",
    justifyContent: "space-between",
    fontSize: fontSizes.xs,
    color: colors.textMuted,
  },
  track: {
    height: "8px",
    width: "100%",
    borderRadius: radii.pill,
    backgroundColor: colors.borderSubtle,
    overflow: "hidden",
  },
  v1Fill: {
    height: "100%",
    backgroundColor: colors.textMuted,
  },
  v2Fill: {
    height: "100%",
    backgroundColor: colors.brandPrimary,
  },
  tableWrap: {
    overflowX: "auto",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    fontSize: fontSizes.xs,
  },
  th: {
    textAlign: "left",
    padding: space.sm,
    borderBottomWidth: "1px",
    borderBottomStyle: "solid",
    borderBottomColor: colors.borderStrong,
    color: colors.textMuted,
  },
  td: {
    padding: space.sm,
    borderBottomWidth: "1px",
    borderBottomStyle: "solid",
    borderBottomColor: colors.borderSubtle,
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
  controls: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: space.sm,
  },
  stageBtn: {
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: colors.borderStrong,
    borderRadius: radii.sm,
    paddingVertical: "4px",
    paddingHorizontal: space.sm,
    backgroundColor: colors.bgSurface,
    color: colors.textPrimary,
    fontSize: fontSizes.xs,
    fontWeight: 600,
    cursor: "pointer",
  },
  stageBtnActive: {
    borderColor: colors.brandPrimary,
    backgroundColor: colors.brandTint,
    color: colors.brandPrimary,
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

export function ImpactRolloutLab({
  evalReport,
  evalLoading,
  onRunEval,
  rolloutStates,
  telemetry,
  onUpdateAllocation,
  onSimulateRegression,
}: ImpactRolloutLabProps) {
  const comparisonRows = evalReport
    ? [
        {
          label: "Quality Score",
          v1Pct: Math.round(evalReport.v1.avgQualityScore * 100),
          v2Pct: Math.round(evalReport.v2.avgQualityScore * 100),
          delta: `+${Math.round(
            (evalReport.v2.avgQualityScore - evalReport.v1.avgQualityScore) * 100
          )}%`,
        },
        {
          label: "FAISS Groundedness",
          v1Pct: Math.round(evalReport.v1.avgGroundednessScore * 100),
          v2Pct: Math.round(evalReport.v2.avgGroundednessScore * 100),
          delta: `+${Math.round(
            (evalReport.v2.avgGroundednessScore -
              evalReport.v1.avgGroundednessScore) *
              100
          )}%`,
        },
        {
          label: "Adversarial Block Rate",
          v1Pct: Math.round(evalReport.v1.adversarialBlockRate * 100),
          v2Pct: Math.round(evalReport.v2.adversarialBlockRate * 100),
          delta: `${Math.round(evalReport.v2.adversarialBlockRate * 100)}%`,
        },
        {
          label: "Est. Time Saved (min)",
          v1Pct: Math.min(100, Math.round((evalReport.v1.avgTimeSavedMinutes / 30) * 100)),
          v2Pct: Math.min(100, Math.round((evalReport.v2.avgTimeSavedMinutes / 30) * 100)),
          v1Display: `${evalReport.v1.avgTimeSavedMinutes}m`,
          v2Display: `${evalReport.v2.avgTimeSavedMinutes}m`,
          delta: `+${(
            evalReport.v2.avgTimeSavedMinutes -
            evalReport.v1.avgTimeSavedMinutes
          ).toFixed(0)}m`,
        },
      ]
    : [];

  return (
    <div {...stylex.props(styles.wrapper)}>
      <section aria-label="A/B evaluation lab" {...stylex.props(styles.card)}>
        <div {...stylex.props(styles.headerRow)}>
          <h2 {...stylex.props(styles.title)}>
            A/B Evaluation Lab (v1 Baseline vs v2 Multi-Agent + FAISS)
          </h2>
          <div {...stylex.props(styles.headerActions)}>
            {evalReport && (
              <span
                data-testid="eval-gate-badge"
                {...stylex.props(
                  evalReport.gatePassed ? styles.badgePass : styles.badgeFail
                )}
              >
                {evalReport.gatePassed ? "CI GATE PASSED" : "CI GATE FAILED"}
              </span>
            )}
            <button
              type="button"
              disabled={evalLoading}
              onClick={() => void onRunEval()}
              {...stylex.props(styles.primaryBtn)}
            >
              {evalLoading ? "Running 9 Benchmarks..." : "Run A/B Eval Benchmark"}
            </button>
          </div>
        </div>

        {!evalReport ? (
          <div {...stylex.props(styles.emptyBox)}>
            Click <strong>Run A/B Eval Benchmark</strong> to compare v1 baseline vs v2
            parallel specialists across all 3 workflows and adversarial safety cases.
          </div>
        ) : (
          <>
            <div {...stylex.props(styles.compareGrid)}>
              {comparisonRows.map((item) => (
                <div key={item.label} {...stylex.props(styles.metricCard)}>
                  <div {...stylex.props(styles.metricHeader)}>
                    <span>{item.label}</span>
                    <span {...stylex.props(styles.deltaBadge)}>{item.delta}</span>
                  </div>
                  <div {...stylex.props(styles.barRow)}>
                    <div {...stylex.props(styles.barLabel)}>
                      <span>v1 Baseline</span>
                      <span>{item.v1Display ?? `${item.v1Pct}%`}</span>
                    </div>
                    <div {...stylex.props(styles.track)}>
                      <div
                        {...stylex.props(styles.v1Fill)}
                        style={{ width: `${item.v1Pct}%` }}
                      />
                    </div>
                  </div>
                  <div {...stylex.props(styles.barRow)}>
                    <div {...stylex.props(styles.barLabel)}>
                      <span>v2 Multi-Agent</span>
                      <span>{item.v2Display ?? `${item.v2Pct}%`}</span>
                    </div>
                    <div {...stylex.props(styles.track)}>
                      <div
                        {...stylex.props(styles.v2Fill)}
                        style={{ width: `${item.v2Pct}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div {...stylex.props(styles.tableWrap)}>
              <table {...stylex.props(styles.table)}>
                <thead>
                  <tr>
                    <th {...stylex.props(styles.th)}>Case</th>
                    <th {...stylex.props(styles.th)}>Workflow</th>
                    <th {...stylex.props(styles.th)}>Category</th>
                    <th {...stylex.props(styles.th)}>v1 Quality</th>
                    <th {...stylex.props(styles.th)}>v2 Quality</th>
                    <th {...stylex.props(styles.th)}>v2 Status</th>
                  </tr>
                </thead>
                <tbody>
                  {evalReport.cases.map((c) => (
                    <tr key={c.caseId}>
                      <td {...stylex.props(styles.td)}>{c.caseId}</td>
                      <td {...stylex.props(styles.td)}>{c.workflowId}</td>
                      <td {...stylex.props(styles.td)}>{c.category}</td>
                      <td {...stylex.props(styles.td)}>
                        {Math.round(c.v1Quality * 100)}%
                      </td>
                      <td {...stylex.props(styles.td)}>
                        {Math.round(c.v2Quality * 100)}%
                      </td>
                      <td {...stylex.props(styles.td)}>
                        {c.v2Status}
                        {c.v2PiiRedacted ? " (PII Redacted)" : ""}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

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
        <h2 {...stylex.props(styles.title)}>
          Gatekeeper-Style Staged Rollout Controller
        </h2>
        {rolloutStates.map((state) => (
          <div key={state.workflowId} {...stylex.props(styles.rolloutRow)}>
            <div {...stylex.props(styles.headerRow)}>
              <strong>{state.workflowId}</strong>
              <span
                {...stylex.props(
                  state.status === "ROLLED_BACK" ? styles.badgeFail : styles.badgePass
                )}
              >
                {state.status} · {state.v2TrafficPct}% v2 traffic
              </span>
            </div>
            <div {...stylex.props(styles.controls)}>
              {STAGE_PRESETS.map((pct) => (
                <button
                  key={pct}
                  type="button"
                  aria-label={`Set ${state.workflowId} to ${pct}%`}
                  onClick={() => void onUpdateAllocation(state.workflowId, pct)}
                  {...stylex.props(
                    styles.stageBtn,
                    state.v2TrafficPct === pct && styles.stageBtnActive
                  )}
                >
                  {pct}%
                </button>
              ))}
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={state.v2TrafficPct}
                aria-label={`Traffic allocation for ${state.workflowId}`}
                onChange={(e) =>
                  void onUpdateAllocation(state.workflowId, Number(e.target.value))
                }
              />
              <button
                type="button"
                onClick={() => void onSimulateRegression(state.workflowId)}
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
