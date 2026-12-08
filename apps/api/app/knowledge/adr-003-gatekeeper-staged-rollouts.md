id: adr-003-gatekeeper-staged-rollouts
title: ADR-003: Gatekeeper-Style Staged Rollouts & Automated Rollback SLOs
category: reliability
tags: gatekeeper, rollout, canary, slo, rollback, monitoring
priority: 1.3

# ADR-003: Gatekeeper-Style Staged Rollouts & Automated Rollback SLOs

## Context
Shipping prompt changes, retrieval tuning, or multi-agent DAG updates directly to 100% of users risks silent quality regressions, safety failures, or tail-latency spikes.

## Decision
1. Every workflow variant (`v1` baseline vs `v2` agent DAG) MUST ship behind a staged traffic allocation gate: `0% -> 1% (dogfood) -> 10% (canary) -> 50% -> 100%`.
2. Automated rollback checks evaluate live telemetry against strict SLOs:
   - **Responsible AI Safety Pass Rate**: `>= 95.0%` (`0.95`)
   - **Tail Latency (P95)**: `<= 1500ms`
3. If either threshold is breached, the Rollout Controller immediately sets `v2_traffic_pct = 0`, marks state `ROLLED_BACK`, and records an actionable `rollback_reason`.

## Consequences
- Guarantees safe, measurable AI feature launches with zero-touch blast-radius containment.
