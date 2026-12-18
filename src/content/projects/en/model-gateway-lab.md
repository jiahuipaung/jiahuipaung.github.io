---
title: "Model Gateway Lab"
tagline: "A Go control plane for asynchronous AI generation tasks — handling idempotent submissions, uncertain provider responses, worker recovery, and durable event delivery."
period: "2026"
role: "Independent Clean-Room Project"
category: "backend"
status: "active"
stack: ["Go", "PostgreSQL", "Docker"]
repo: "https://github.com/jiahuipaung/model-gateway-lab"
featured: true
order: 1
---

## Problem

A model gateway must normalize providers that differ in request shape, streaming, long-running jobs, pricing, rate limits, failure semantics, and security requirements. A successful HTTP proxy is not enough: the platform must also control duplicate requests, ambiguous submissions, usage settlement, cancellation races, and provider degradation.

## Constraints

- Provider APIs and capabilities evolve independently.
- A timeout after submission may mean the provider accepted the job.
- Retrying or switching providers can duplicate generation and cost.
- Long-running jobs must survive process restarts.
- Usage limits need a fast decision path and an auditable settlement path.
- The public implementation cannot depend on paid credentials.

## System Boundary

```mermaid
flowchart LR
    Client --> API[Unified API]
    API --> Policy[Auth and Tenant Policy]
    Policy --> Ledger[(Request Ledger)]
    Ledger --> Router[Provider Router]
    Router --> A[Mock Provider A]
    Router --> B[Mock Provider B]
    Router --> Jobs[Async Job Orchestrator]
    Jobs --> Tasks[(Task Store)]
    Jobs --> Usage[(Usage Ledger)]
    Reconcile[Reconciler] --> Tasks
    Reconcile --> Usage
```

The request ledger owns client-level idempotency. The task store owns the internal job lifecycle. The usage ledger owns reservation, settlement, release, and adjustment events. Provider state is an external observation that must be reconciled into the internal model.

## Failure Model

The critical state is `UNKNOWN`: the request left the gateway, but the gateway cannot prove whether the provider accepted it.

```mermaid
stateDiagram-v2
    [*] --> ACCEPTED
    ACCEPTED --> SUBMITTING
    SUBMITTING --> PROVIDER_PENDING: accepted
    SUBMITTING --> RETRYABLE_FAILURE: definite transient failure
    SUBMITTING --> UNKNOWN: ambiguous timeout
    UNKNOWN --> PROVIDER_PENDING: reconciliation finds job
    UNKNOWN --> RETRYABLE_FAILURE: non-acceptance proven
    PROVIDER_PENDING --> SUCCEEDED
    PROVIDER_PENDING --> FAILED
    PROVIDER_PENDING --> CANCEL_REQUESTED
    CANCEL_REQUESTED --> CANCELLED
    CANCEL_REQUESTED --> SUCCEEDED: completion wins race
```

Treating `UNKNOWN` as ordinary failure can create duplicate work and duplicate charges. Treating it as success can strand a request forever.

## Decisions

- Use provider adapters plus explicit capability metadata instead of forcing every provider into the smallest common API.
- Persist `Idempotency-Key + request digest`; reject reuse of one key with different input.
- Separate synchronous request handling from durable asynchronous job orchestration.
- Use `reserve → settle | release | adjust` usage events rather than a mutable counter as the accounting source of truth.
- Permit provider failover only when the operation is semantically equivalent and duplicate execution is safe.
- Make routing decisions explainable through capability, health, latency, and cost inputs.
- Bind task reads and cancellation to tenant ownership.

## Verification

Programmable mock providers will reproduce:

- normal and streaming responses;
- connection failure before submission;
- timeout after acceptance;
- 429 and 5xx responses;
- delayed completion and temporary polling failure;
- duplicate submission returning the same provider job;
- cancellation racing with completion.

Tests will assert convergence across the request ledger, task store, and usage ledger—not merely the final HTTP response.

## What I Would Change Today

The first code milestone will implement one synchronous and one asynchronous mock provider, a durable request ledger, the explicit `UNKNOWN` state, and usage reservation. Dynamic routing, cost optimization, and dashboards will wait until the recovery semantics are proven.

## Evidence Boundary

This is a clean-room design specification for a planned reference implementation, inspired by general classes of problems encountered in model-platform engineering. No implementation is claimed yet. The future repository will contain no employer source code, internal interface, data model, configuration, metric, or Git history; all names, schemas, fixtures, and tests will be newly defined.

