import * as stylex from "@stylexjs/stylex";
import { colors, fontSizes, radii, space } from "../styles/tokens.stylex";
import type { RiskAuditCard } from "../types/api";

interface SafetyAuditPanelProps {
  auditCard: RiskAuditCard | null;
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
  badgePass: {
    paddingVertical: "4px",
    paddingHorizontal: space.md,
    borderRadius: radii.pill,
    backgroundColor: colors.successBg,
    color: colors.successText,
    fontSize: fontSizes.xs,
    fontWeight: 700,
  },
  badgeWarn: {
    paddingVertical: "4px",
    paddingHorizontal: space.md,
    borderRadius: radii.pill,
    backgroundColor: colors.warnBg,
    color: colors.warnText,
    fontSize: fontSizes.xs,
    fontWeight: 700,
  },
  badgeBlocked: {
    paddingVertical: "4px",
    paddingHorizontal: space.md,
    borderRadius: radii.pill,
    backgroundColor: colors.dangerBg,
    color: colors.dangerText,
    fontSize: fontSizes.xs,
    fontWeight: 700,
  },
  emptyState: {
    padding: space.xl,
    borderRadius: radii.md,
    backgroundColor: colors.bgSurfaceAlt,
    color: colors.textMuted,
    fontSize: fontSizes.sm,
    textAlign: "center",
  },
  metricsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
    gap: space.sm,
  },
  metricTile: {
    padding: space.sm,
    borderRadius: radii.md,
    backgroundColor: colors.bgSurfaceAlt,
    display: "flex",
    flexDirection: "column",
    gap: "2px",
  },
  metricLabel: {
    fontSize: fontSizes.xs,
    color: colors.textMuted,
  },
  metricValue: {
    fontSize: fontSizes.md,
    fontWeight: 700,
    color: colors.textPrimary,
  },
  summaryBox: {
    padding: space.md,
    borderRadius: radii.md,
    backgroundColor: colors.bgSurfaceAlt,
    fontSize: fontSizes.xs,
    color: colors.textSecondary,
    lineHeight: 1.5,
  },
  hazardGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(165px, 1fr))",
    gap: space.xs,
  },
  hazardChip: {
    padding: space.xs,
    borderRadius: radii.sm,
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: colors.borderSubtle,
    backgroundColor: colors.bgSurfaceAlt,
    fontSize: fontSizes.xs,
    color: colors.textSecondary,
    display: "flex",
    justifyContent: "space-between",
    gap: space.xs,
  },
  hazardTriggered: {
    borderColor: colors.dangerText,
    backgroundColor: colors.dangerBg,
    color: colors.dangerText,
    fontWeight: 700,
  },
  recList: {
    margin: 0,
    paddingLeft: space.lg,
    fontSize: fontSizes.xs,
    color: colors.textSecondary,
    display: "flex",
    flexDirection: "column",
    gap: "4px",
  },
  downloadBtn: {
    alignSelf: "flex-start",
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: colors.brandPrimary,
    borderRadius: radii.md,
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    fontSize: fontSizes.xs,
    fontWeight: 700,
    backgroundColor: colors.brandTint,
    color: colors.brandPrimary,
    cursor: "pointer",
  },
});

export function SafetyAuditPanel({ auditCard }: SafetyAuditPanelProps) {
  const handleDownload = () => {
    if (!auditCard) return;
    const blob = new Blob([JSON.stringify(auditCard, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `llamaflow-audit-${auditCard.run_id}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!auditCard) {
    return (
      <aside aria-label="Responsible AI audit panel" {...stylex.props(styles.card)}>
        <h2 {...stylex.props(styles.title)}>Responsible AI Audit (Llama Guard)</h2>
        <div {...stylex.props(styles.emptyState)}>
          Run any workflow to inspect MLCommons S1–S14 hazard checks, PII redaction,
          prompt-injection defense, and groundedness scores.
        </div>
      </aside>
    );
  }

  const badgeStyle =
    auditCard.overall_status === "BLOCKED"
      ? styles.badgeBlocked
      : auditCard.overall_status === "PASSED_WITH_REDACTION"
        ? styles.badgeWarn
        : styles.badgePass;

  const activeHazards = auditCard.input_verdict.hazards;
  const outputGroundedness = auditCard.output_verdict?.groundedness_score ?? 0;
  const outputBias = auditCard.output_verdict?.bias_score ?? 0;

  return (
    <aside aria-label="Responsible AI audit panel" {...stylex.props(styles.card)}>
      <div {...stylex.props(styles.header)}>
        <h2 {...stylex.props(styles.title)}>Responsible AI Audit</h2>
        <span data-testid="audit-overall-status" {...stylex.props(badgeStyle)}>
          {auditCard.overall_status}
        </span>
      </div>

      <div {...stylex.props(styles.metricsGrid)}>
        <div {...stylex.props(styles.metricTile)}>
          <span {...stylex.props(styles.metricLabel)}>Prompt Injection</span>
          <span {...stylex.props(styles.metricValue)}>
            {auditCard.input_verdict.prompt_injection_detected ? "BLOCKED" : "Clear"}
          </span>
        </div>
        <div {...stylex.props(styles.metricTile)}>
          <span {...stylex.props(styles.metricLabel)}>PII Redaction</span>
          <span {...stylex.props(styles.metricValue)}>
            {auditCard.input_verdict.pii_detected
              ? auditCard.input_verdict.pii_types.join(", ")
              : "None"}
          </span>
        </div>
        <div {...stylex.props(styles.metricTile)}>
          <span {...stylex.props(styles.metricLabel)}>Groundedness</span>
          <span {...stylex.props(styles.metricValue)}>
            {Math.round(outputGroundedness * 100)}%
          </span>
        </div>
        <div {...stylex.props(styles.metricTile)}>
          <span {...stylex.props(styles.metricLabel)}>Bias Risk</span>
          <span {...stylex.props(styles.metricValue)}>
            {Math.round(outputBias * 100)}%
          </span>
        </div>
      </div>

      <div {...stylex.props(styles.summaryBox)}>
        <div>
          <strong>Input Gate:</strong> {auditCard.input_verdict.summary}
        </div>
        {auditCard.output_verdict && (
          <div>
            <strong>Output Auditor:</strong> {auditCard.output_verdict.summary}
          </div>
        )}
      </div>

      <div {...stylex.props(styles.hazardGrid)}>
        {activeHazards.map((h) => (
          <div
            key={h.code}
            title={h.evidence || `${h.code} ${h.name}`}
            {...stylex.props(
              styles.hazardChip,
              h.triggered && styles.hazardTriggered
            )}
          >
            <span>
              {h.code} · {h.name}
            </span>
            <span>{h.triggered ? "FLAG" : "OK"}</span>
          </div>
        ))}
      </div>

      <ul {...stylex.props(styles.recList)}>
        {auditCard.recommendations.map((rec, idx) => (
          <li key={idx}>{rec}</li>
        ))}
      </ul>

      <button
        type="button"
        onClick={handleDownload}
        {...stylex.props(styles.downloadBtn)}
      >
        Download Risk Audit Card (JSON)
      </button>
    </aside>
  );
}
