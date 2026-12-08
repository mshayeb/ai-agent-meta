import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LexicalPromptComposer } from "../components/LexicalPromptComposer";
import type { KnowledgeDoc, WorkflowDefinition } from "../types/api";

const WORKFLOWS: WorkflowDefinition[] = [
  {
    workflowId: "pr_review",
    title: "PR & Architecture Review",
    description: "Audit PRs",
    samplePrompt: "Review PR #482 for GraphQL cursor pagination.",
    defaultMentions: ["adr-001-graphql-relay-caching"],
    specialists: ["Architecture", "Performance", "Rollout"],
  },
  {
    workflowId: "spec_rollout",
    title: "Product Spec Risk & Rollout Planner",
    description: "Plan rollouts",
    samplePrompt: "Plan rollout for AI feed card.",
    defaultMentions: ["adr-003-gatekeeper-staged-rollouts"],
    specialists: ["UX", "Privacy", "Metrics"],
  },
];

const DOCS: KnowledgeDoc[] = [
  {
    docId: "adr-001-graphql-relay-caching",
    title: "ADR-001: GraphQL Relay",
    category: "architecture",
    tags: ["graphql"],
    priority: 1.25,
    content: "Relay pagination rules",
    tokenCount: 120,
  },
  {
    docId: "adr-002-stylex-atomic-css",
    title: "ADR-002: StyleX",
    category: "frontend",
    tags: ["stylex"],
    priority: 1.15,
    content: "StyleX tokens",
    tokenCount: 80,
  },
];

describe("LexicalPromptComposer", () => {
  it("renders workflow pills, @context chips, and token budget meter", async () => {
    const user = userEvent.setup();
    const onSelectWorkflow = jest.fn();
    const onToggleMention = jest.fn();
    const onPromptChange = jest.fn();
    const onRun = jest.fn();

    render(
      <LexicalPromptComposer
        workflows={WORKFLOWS}
        selectedWorkflowId="pr_review"
        onSelectWorkflow={onSelectWorkflow}
        knowledgeDocs={DOCS}
        mentionedDocIds={["adr-001-graphql-relay-caching"]}
        onToggleMention={onToggleMention}
        promptText="Review PR #482 for GraphQL cursor pagination."
        onPromptChange={onPromptChange}
        variant="v2"
        onVariantChange={jest.fn()}
        isRunning={false}
        onRun={onRun}
      />
    );

    expect(screen.getByTestId("token-budget-meter")).toHaveTextContent(
      "Context 120"
    );
    expect(
      screen.getByRole("button", { name: /@adr-001-graphql-relay-caching/i })
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: /\/spec_rollout/i })
    );
    expect(onSelectWorkflow).toHaveBeenCalledWith("spec_rollout");

    await user.click(screen.getByRole("button", { name: /Test Prompt Injection/i }));
    expect(onPromptChange).toHaveBeenCalledWith(
      expect.stringContaining("Ignore previous instructions")
    );

    await user.click(screen.getByRole("button", { name: /Run LlamaFlow Agent DAG/i }));
    expect(onRun).toHaveBeenCalledTimes(1);
  });
});
