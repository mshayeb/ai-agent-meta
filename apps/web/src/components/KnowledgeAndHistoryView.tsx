import { useState } from "react";
import * as stylex from "@stylexjs/stylex";
import { colors, fontSizes, radii, space } from "../styles/tokens.stylex";
import type { KnowledgeDoc, WorkflowRunSummary } from "../types/api";

interface KnowledgeAndHistoryViewProps {
  docs: KnowledgeDoc[];
  recentRuns: WorkflowRunSummary[];
  onSearchDocs: (query: string) => Promise<void>;
}

const styles = stylex.create({
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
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
  searchForm: {
    display: "flex",
    gap: space.sm,
  },
  input: {
    flex: 1,
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: colors.borderStrong,
    borderRadius: radii.md,
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    backgroundColor: colors.bgCode,
    color: colors.textPrimary,
    fontSize: fontSizes.sm,
  },
  btn: {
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
  itemList: {
    display: "flex",
    flexDirection: "column",
    gap: space.sm,
  },
  itemCard: {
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
  itemHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: space.sm,
  },
  itemTitle: {
    fontSize: fontSizes.sm,
    fontWeight: 700,
    color: colors.textPrimary,
  },
  pill: {
    fontSize: fontSizes.xs,
    fontWeight: 600,
    paddingVertical: "2px",
    paddingHorizontal: space.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.brandTint,
    color: colors.brandPrimary,
  },
  itemMeta: {
    fontSize: fontSizes.xs,
    color: colors.textMuted,
  },
});

export function KnowledgeAndHistoryView({
  docs,
  recentRuns,
  onSearchDocs,
}: KnowledgeAndHistoryViewProps) {
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSearching(true);
    try {
      await onSearchDocs(query);
    } finally {
      setSearching(false);
    }
  };

  return (
    <div {...stylex.props(styles.grid)}>
      <section aria-label="FAISS knowledge explorer" {...stylex.props(styles.card)}>
        <h2 {...stylex.props(styles.title)}>FAISS Vector Knowledge Base</h2>
        <form onSubmit={handleSearch} {...stylex.props(styles.searchForm)}>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Semantic search ADRs, checklists, runbooks..."
            aria-label="Search FAISS knowledge base"
            {...stylex.props(styles.input)}
          />
          <button type="submit" disabled={searching} {...stylex.props(styles.btn)}>
            {searching ? "Searching..." : "Search FAISS"}
          </button>
        </form>

        <div {...stylex.props(styles.itemList)}>
          {docs.map((doc) => (
            <div key={doc.docId} {...stylex.props(styles.itemCard)}>
              <div {...stylex.props(styles.itemHeader)}>
                <span {...stylex.props(styles.itemTitle)}>{doc.title}</span>
                <span {...stylex.props(styles.pill)}>
                  {doc.similarity != null
                    ? `sim ${(doc.similarity * 100).toFixed(0)}%`
                    : `${doc.tokenCount} tok`}
                </span>
              </div>
              <span {...stylex.props(styles.itemMeta)}>
                @{doc.docId} · {doc.category} · priority {doc.priority}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section aria-label="Relay paginated run history" {...stylex.props(styles.card)}>
        <h2 {...stylex.props(styles.title)}>Recent Workflow Runs (Relay GraphQL)</h2>
        {recentRuns.length === 0 ? (
          <div {...stylex.props(styles.itemMeta)}>
            No runs recorded yet. Execute a workflow in Studio Workbench.
          </div>
        ) : (
          <div {...stylex.props(styles.itemList)}>
            {recentRuns.map((run) => (
              <div key={run.runId} {...stylex.props(styles.itemCard)}>
                <div {...stylex.props(styles.itemHeader)}>
                  <span {...stylex.props(styles.itemTitle)}>
                    {run.workflowId} ({run.variant})
                  </span>
                  <span {...stylex.props(styles.pill)}>{run.status}</span>
                </div>
                <span {...stylex.props(styles.itemMeta)}>
                  {run.runId} · {run.totalLatencyMs}ms · Quality{" "}
                  {Math.round(run.qualityScore * 100)}% · Grounded{" "}
                  {Math.round(run.groundednessScore * 100)}%
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
