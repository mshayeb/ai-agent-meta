id: runbook-feed-latency-spike
title: Runbook: Feed & GraphQL P95 Latency Spike Triage
category: runbook
tags: incident, latency, p95, graphql, cache, timeout, triage
priority: 1.2

# Runbook: Feed & GraphQL P95 Latency Spike Triage

## Symptoms
- GraphQL P95 latency exceeds `1500ms` SLO or downstream Redis/cache hit ratio drops below `85%`.
- Elevated retry amplification and worker queue saturation.

## Immediate Triage Steps (First 5 Minutes)
1. **Check Recent Rollouts**: Inspect Gatekeeper `v2` traffic shifts in the last 30 minutes; trigger immediate rollback to `0%` if correlated with the latency knee.
2. **Isolate Fan-Out Resolvers**: Verify DataLoader batching is active and cap unbounded `topK` / `first` parameters.
3. **Shed Non-Critical Load**: Disable optional async enrichment stages and enforce circuit breakers (`timeout <= 2s`, bounded retries with jitter).
4. **Postmortem Follow-Up**: Capture exact span latencies, add a regression case to `packages/evals`, and tighten canary alert thresholds.
