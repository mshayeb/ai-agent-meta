// @ts-check

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: "LlamaFlow Docs",
  tagline: "Responsible AI Agent Orchestration & Rollout Impact Studio on the Meta OSS Stack",
  url: "https://mshayeb.github.io",
  baseUrl: "/ai-agent-meta/",
  onBrokenLinks: "throw",
  markdown: {
    mermaid: true,
    hooks: {
      onBrokenMarkdownLinks: "throw",
    },
  },
  themes: ["@docusaurus/theme-mermaid"],
  presets: [
    [
      "@docusaurus/preset-classic",
      {
        docs: {
          routeBasePath: "/",
          sidebarPath: require.resolve("./sidebars.js"),
        },
        blog: false,
        theme: {
          customCss: require.resolve("./src/css/custom.css"),
        },
      },
    ],
  ],
  themeConfig: {
    colorMode: {
      defaultMode: "light",
      respectPrefersColorScheme: true,
    },
    navbar: {
      title: "LlamaFlow",
      items: [
        { to: "/", label: "Architecture", position: "left" },
        { to: "/adrs/adr-001-dual-mode-llama", label: "ADRs", position: "left" },
        { to: "/responsible-ai-model-card", label: "Model Card", position: "left" },
        { to: "/quickstart-live-llama", label: "Quickstart", position: "left" },
        { to: "/verification-results", label: "Results", position: "left" },
        {
          href: "https://github.com/mshayeb/ai-agent-meta",
          label: "GitHub",
          position: "right",
        },
      ],
    },
    footer: {
      style: "dark",
      links: [
        {
          title: "Documentation",
          items: [
            { label: "Architecture Overview", to: "/" },
            { label: "Responsible AI Model Card", to: "/responsible-ai-model-card" },
            { label: "Quickstart & Live Llama", to: "/quickstart-live-llama" },
            { label: "Benchmark & Test Results", to: "/verification-results" },
          ],
        },
        {
          title: "Meta Open-Source Stack",
          items: [
            { label: "React & StyleX", href: "https://stylexjs.com/" },
            { label: "Lexical", href: "https://lexical.dev/" },
            { label: "FAISS & Llama", href: "https://llama.meta.com/" },
          ],
        },
      ],
      copyright: "Copyright © 2026 LlamaFlow Contributors. Built with Meta Docusaurus.",
    },
  },
};

module.exports = config;
