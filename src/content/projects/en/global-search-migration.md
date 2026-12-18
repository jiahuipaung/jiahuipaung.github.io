---
title: "Global Search Infrastructure"
tagline: "De-identified case study of an Algolia-to-Elasticsearch migration: API compatibility, dual-write with Transactional Outbox, shadow reads, and result comparison."
period: "2026"
role: "Backend Engineering Intern"
category: "backend"
status: "shipped"
stack: ["Go", "Elasticsearch", "Redis", "Nacos"]
featured: true
order: 3
---

## Problem

A live search platform must move from one engine to another while clients continue to read and write. Compatibility includes more than method names: schemas, filters, multilingual fields, ranking, pagination, and error behavior can all drift.

The hardest part is maintaining a recoverable synchronization intent and proving that the new engine is both operationally convergent and semantically acceptable.

## Constraints

- The relational database remains the source of business truth.
- Search indexes are derived and rebuildable, but temporary loss still affects users.
- Two engines may be active during migration and may succeed independently.
- Duplicate, delayed, and out-of-order writes are expected.
- Shadow traffic adds real downstream load.
- Similarity with the old engine is not the same as user relevance.

## System Boundary

```mermaid
flowchart LR
    Business[Business Transaction] --> DB[(Business DB)]
    Business --> Outbox[(Outbox)]
    Worker[Lease-based Worker] --> Outbox
    Worker --> Old[Existing Search Engine]
    Worker --> New[New Search Engine]
    Read[Search API] --> Switch[Dynamic Routing]
    Switch --> Old
    Switch --> New
    Shadow[Shadow Evaluator] --> Old
    Shadow --> New
    Reconcile[Reconciler] --> DB
    Reconcile --> Old
    Reconcile --> New
```

The database owns business facts. The outbox owns durable synchronization intent. Search engines are versioned projections. Workers execute delivery but do not become the source of truth.

## Failure Model

An early retry design created work only after the database transaction committed. A crash or temporary queue-store failure between those operations left valid business data with no synchronization task. Retrying an absent task cannot recover it.

Dual-engine migration adds partial success: one target can accept a version while the other fails. Timeout also creates an unknown result, and an old event can arrive after a newer update or deletion.

## Decisions

- Commit business data and outbox intent in one local transaction.
- Track target delivery independently during the dual-write phase.
- Claim work in a short transaction with a lease and claim token; perform network I/O outside the transaction.
- Use compare-and-set when completing work so an expired worker cannot overwrite a new owner.
- Accept at-least-once delivery and use stable document IDs plus monotonic business versions.
- Keep deletions in the same version sequence so delayed updates cannot resurrect removed documents.
- Use dynamic routing and sampled shadow reads with independent timeout and concurrency limits.
- Separate migration compatibility metrics from human-labelled relevance metrics.

## Verification

The key checks are:

- inject failure between business commit and the former retry path;
- crash a worker after a search write but before local completion;
- deliver older versions after newer updates and deletions;
- force one search target to fail while the other succeeds;
- compare counts, IDs, versions, and selected content fields during reconciliation;
- measure result overlap separately from labelled ranking quality.

## What I Would Change Today

I would formalize the version and deletion contract before building migration adapters, make reconciliation a first-class product surface, use stable traffic buckets instead of per-request randomness, and require failure-injection tests before expanding traffic.

## Evidence Boundary

This is a de-identified professional case study. It contains no employer source code or internal schema. Unsupported traffic, accuracy, and incident-free claims are intentionally omitted. Any future code sample will be an independent implementation of a generic worker, reconciliation tool, or shadow evaluator.

