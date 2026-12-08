import * as stylex from "@stylexjs/stylex";
import { colors, fontSizes, radii, space } from "../styles/tokens.stylex";
import type { HealthStatus } from "../types/api";

export type ActiveTab = "studio" | "rollout" | "knowledge";

interface HeaderBarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  health: HealthStatus | null;
  darkMode: boolean;
  onToggleTheme: () => void;
}

const styles = stylex.create({
  header: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.md,
    paddingVertical: space.md,
    paddingHorizontal: space.xl,
    backgroundColor: colors.bgSurface,
    borderBottomWidth: "1px",
    borderBottomStyle: "solid",
    borderBottomColor: colors.borderSubtle,
  },
  brandRow: {
    display: "flex",
    alignItems: "center",
    gap: space.md,
  },
  logoBadge: {
    width: "34px",
    height: "34px",
    borderRadius: radii.md,
    backgroundColor: colors.brandPrimary,
    color: "#FFFFFF",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: 700,
    fontSize: fontSizes.md,
  },
  titleGroup: {
    display: "flex",
    flexDirection: "column",
  },
  title: {
    margin: 0,
    fontSize: fontSizes.lg,
    fontWeight: 700,
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: fontSizes.xs,
    color: colors.textMuted,
  },
  nav: {
    display: "flex",
    alignItems: "center",
    gap: space.xs,
    backgroundColor: colors.bgSurfaceAlt,
    padding: space.xs,
    borderRadius: radii.md,
  },
  navBtn: {
    borderWidth: 0,
    borderRadius: radii.sm,
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    fontSize: fontSizes.sm,
    fontWeight: 600,
    cursor: "pointer",
    backgroundColor: "transparent",
    color: colors.textSecondary,
  },
  navBtnActive: {
    backgroundColor: colors.bgSurface,
    color: colors.brandPrimary,
    boxShadow: "0 1px 2px rgba(15, 23, 42, 0.08)",
  },
  controls: {
    display: "flex",
    alignItems: "center",
    gap: space.sm,
  },
  modeBadge: {
    fontSize: fontSizes.xs,
    fontWeight: 600,
    paddingVertical: space.xs,
    paddingHorizontal: space.md,
    borderRadius: radii.pill,
    backgroundColor: colors.brandTint,
    color: colors.brandPrimary,
  },
  themeBtn: {
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: colors.borderStrong,
    borderRadius: radii.sm,
    paddingVertical: space.xs,
    paddingHorizontal: space.md,
    fontSize: fontSizes.xs,
    fontWeight: 600,
    backgroundColor: colors.bgSurfaceAlt,
    color: colors.textPrimary,
    cursor: "pointer",
  },
});

export function HeaderBar({
  activeTab,
  onTabChange,
  health,
  darkMode,
  onToggleTheme,
}: HeaderBarProps) {
  const modeLabel = health
    ? `${health.mode === "live" ? "Live Llama" : "Demo Mode"} · ${health.model}`
    : "Connecting...";

  return (
    <header {...stylex.props(styles.header)}>
      <div {...stylex.props(styles.brandRow)}>
        <div {...stylex.props(styles.logoBadge)}>LF</div>
        <div {...stylex.props(styles.titleGroup)}>
          <h1 {...stylex.props(styles.title)}>LlamaFlow</h1>
          <span {...stylex.props(styles.subtitle)}>
            React 19 · StyleX · Lexical · GraphQL · FAISS · Llama Guard
          </span>
        </div>
      </div>

      <nav aria-label="Primary navigation" {...stylex.props(styles.nav)}>
        <button
          type="button"
          onClick={() => onTabChange("studio")}
          {...stylex.props(styles.navBtn, activeTab === "studio" && styles.navBtnActive)}
        >
          Studio Workbench
        </button>
        <button
          type="button"
          onClick={() => onTabChange("rollout")}
          {...stylex.props(styles.navBtn, activeTab === "rollout" && styles.navBtnActive)}
        >
          Impact & Rollout Lab
        </button>
        <button
          type="button"
          onClick={() => onTabChange("knowledge")}
          {...stylex.props(styles.navBtn, activeTab === "knowledge" && styles.navBtnActive)}
        >
          Knowledge & Safety
        </button>
      </nav>

      <div {...stylex.props(styles.controls)}>
        <span data-testid="mode-badge" {...stylex.props(styles.modeBadge)}>
          {modeLabel}
        </span>
        <button
          type="button"
          onClick={onToggleTheme}
          {...stylex.props(styles.themeBtn)}
        >
          {darkMode ? "Light Theme" : "Dark Theme"}
        </button>
      </div>
    </header>
  );
}
