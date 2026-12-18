---
title: "Multi-Agent Content Workflow"
tagline: "De-identified case study & independent reconstruction: two-stage brief/article pipelines, deterministic audits, progressive quality gates, and feedback-driven revision."
period: "2026"
role: "Backend & Agent Intern"
category: "agent"
status: "shipped"
stack: ["Go", "Python", "CrewAI Flow", "Agent Memory"]
featured: true
order: 4
---

## Problem

A multi-stage content workflow uses language models for planning, research, writing, and evaluation. Models are probabilistic, external tools can fail, and quality checks have different error costs. Adding more agents does not by itself create a reliable system.

The engineering question is how deterministic code should own state, contracts, budgets, retries, and termination while models retain only the semantic work that requires them.

## Constraints

- Invalid topics should fail before expensive generation.
- Real-time facts must come from controlled tools, not model memory.
- Structured outputs can be missing or malformed.
- Retrying without feedback may only resample the same failure.
- A semantic judge can disagree with deterministic rules and needs calibration.
- Cost comparisons are invalid if quality constraints differ.

## System Boundary

```mermaid
flowchart LR
    Topic --> Brief[Brief Pipeline]
    Brief --> GateA[Deterministic Admission]
    GateA --> GateB[Semantic Quality]
    GateB --> Store[(Brief Store)]
    Store --> Article[Article Pipeline]
    Article --> Audit[Deterministic Audit]
    Audit --> Judge[Semantic Judge]
    Article --> Tools[Controlled Data Tools]
    Judge --> Human[Human Review / Fallback]
    Article --> Result[(Task and Result Store)]
```

The workflow engine owns stage order and termination. Typed state owns cross-stage contracts. Deterministic checks own rules with stable expected answers. Models own generation and semantic evaluation. Humans own unresolved or high-cost decisions.

## Failure Model

- A low-quality brief reaches writing and wastes the most expensive tokens.
- A retry repeats generation without feeding back the reason for failure.
- A judge omits one requested dimension or changes output shape.
- A callback succeeds and accidentally overwrites an internal terminated state.
- A writer invents current facts because it has unrestricted search access or relies on training memory.
- Memory stores a field but the field never enters retrieval or evaluation, creating a false learning claim.

## Decisions

- Split brief admission from article generation so cheap failure occurs early.
- Use typed contracts and explicit workflow state instead of passing unstructured dictionaries.
- Separate deterministic rules from semantic evaluation.
- Give the writer a structured data-request channel rather than unrestricted search.
- Send only disputed dimensions to a judge; preserve consensus rather than asking the judge to re-decide everything.
- Keep the best version across reflection attempts because rewriting is not monotonic.
- Preserve failed-but-valuable output for human review instead of discarding paid work.
- Make memory an evaluated feature, not a claim inferred from the existence of a table.

## Verification

The independent reconstruction tests deterministic control flow with mocked network and model boundaries. Scenarios cover admission failure, bounded quality retry, retry exhaustion, conditional quality-check skipping, callback behavior, and malformed persisted data.

Model-generated prose is not asserted as an exact string. Tests assert typed structure, legal state transitions, budget limits, and the branch taken after each result. Semantic quality requires a separate labelled evaluation set and repeated-run analysis.

## What I Would Change Today

The next iteration will feed judge and audit failures back into the exact generating stage, add a small human-labelled calibration set, record complete task traces for replay, and measure memory against no-memory and episodic-only baselines before claiming improvement.

## Evidence Boundary

The professional system is represented only as a de-identified case. The public Article Generator is an independent reconstruction and is not employer source code. Local tests demonstrate the reconstruction's control flow; they do not establish former production scale, online quality, or cost reduction.

