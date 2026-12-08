id: adr-002-stylex-atomic-css
title: ADR-002: StyleX Atomic CSS-in-JS & Design Token Governance
category: frontend
tags: stylex, react, ui, performance, design-system
priority: 1.15

# ADR-002: StyleX Atomic CSS-in-JS & Design Token Governance

## Context
Large-scale React 19 product surfaces suffer from CSS specificity collisions, runtime style injection overhead, and bundle bloat when feature teams author ad-hoc stylesheets.

## Decision
1. Standardize component styling on `@stylexjs/stylex` with static `stylex.create` style maps and compiled atomic CSS output.
2. Define shared semantic color, spacing, elevation, and typography variables via `stylex.defineVars` (`tokens.stylex.ts`) to guarantee light/dark theme parity and WCAG AA contrast.
3. Disallow dynamic runtime CSS rule generation inside hot list/feed render paths; pass conditional variants through deterministic style arrays.

## Consequences
- Zero-runtime CSS overhead with deterministic specificity and small atomic stylesheet payloads.
- Consistent visual polish across studio, trace waterfall, and rollout dashboards.
