/** @type {import('@docusaurus/plugin-content-docs').SidebarsConfig} */
const sidebars = {
  docsSidebar: [
    "intro",
    {
      type: "category",
      label: "Architecture Decision Records",
      collapsed: false,
      items: [
        "adrs/adr-001-dual-mode-llama",
        "adrs/adr-002-faiss-local-rag-budgeter",
        "adrs/adr-003-llama-guard-responsible-ai-gate",
      ],
    },
    "responsible-ai-model-card",
    "quickstart-live-llama",
    "verification-results",
  ],
};

module.exports = sidebars;
