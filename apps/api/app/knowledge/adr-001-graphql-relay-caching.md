id: adr-001-graphql-relay-caching
title: ADR-001: GraphQL Relay Cursor Pagination & Request Coalescing
category: architecture
tags: graphql, relay, caching, pagination, scalability
priority: 1.25

# ADR-001: GraphQL Relay Cursor Pagination & Request Coalescing

## Context
Product feeds and workflow history tables scale poorly with offset-based pagination (`LIMIT/OFFSET`) due to row drift and O(N) scans under concurrent writes. Downstream resolvers also risk N+1 fan-out queries when hydrating nested entities.

## Decision
1. All list endpoints in GraphQL MUST expose Relay-compliant `Connection`, `Edge`, and `PageInfo` types using opaque base64 cursors (`first`, `after`).
2. Downstream storage and service calls MUST batch keys per request using DataLoader-style coalescing rather than issuing per-item queries inside field resolvers.
3. Read models and transport resolvers MUST stay decoupled so caching layers can normalize objects by stable global IDs.

## Consequences
- Eliminates page drift during live writes and caps tail-latency amplification.
- Enforces predictable memory and database I/O bounds across high-QPS product endpoints.
