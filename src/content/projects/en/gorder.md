---
title: "GOrder"
tagline: "A Go microservice project connecting orders, stock checks, Stripe payments, and fulfilment — with explicit state transitions and tests for duplicate payment events and retries."
period: "2025 — 2026"
role: "Independent Reconstruction"
category: "backend"
status: "active"
stack: ["Go", "gRPC", "MongoDB", "MySQL", "RabbitMQ", "Stripe"]
repo: "https://github.com/jiahuipaung/gorder"
featured: true
order: 2
---

## Problem

An order workflow spans order state, payment confirmation, stock, a message broker, and fulfillment. These components do not share one transaction, while payment webhooks and broker deliveries may be duplicated, delayed, or observed with an unknown result.

The key question is not how to build another checkout API. It is how to make every business effect converge when the same event is delivered more than once or a process crashes between a database commit and message acknowledgement.

## Constraints

- Delivery is at least once; duplicate messages are normal input.
- A database commit and a broker acknowledgement cannot be atomic.
- Payment providers retry webhooks and may return ambiguous network results.
- Stock correctness must survive concurrent requests and expired reservations.
- Failed work must remain recoverable and auditable.

## System Boundary

```mermaid
flowchart LR
    Client --> Order[Order Service]
    Order --> ODB[(Order DB)]
    Order --> Stock[Stock Service]
    Stock --> SDB[(Stock DB)]
    Order --> MQ[(Broker)]
    MQ --> Payment[Payment Service]
    Payment --> PSP[Payment Provider]
    PSP -->|webhook| Payment
    Payment --> MQ
    MQ --> Order
    MQ --> Fulfillment
```

Order DB owns order state. Stock DB owns stock and reservation state. The payment provider owns the external payment fact, while the local system owns the durable receipt and processing result. The broker transports events; it is not the business source of truth.

## Failure Model

A representative failure window is:

```text
receive payment-succeeded
→ commit local business transaction
→ crash before ACK
→ broker redelivers
→ consumer executes the effect again unless business idempotency exists
```

Other important windows include database success followed by message-publish failure, an acknowledged payment webhook followed by local event loss, and an expired stock reservation racing with payment success.

## Decisions

### Professional repair

- Use a stable payment event ID and a database uniqueness constraint.
- Record event consumption and apply the conditional order-state transition in one local transaction.
- Acknowledge only after that transaction commits; a duplicate then becomes a safe no-op.

These are the repair principles derived from the professional incident. The case
does not claim ownership of unrelated team architecture or unverified production
features.

### Current redesign for the independent reconstruction

- Protect `waiting_for_payment -> paid` with one conditional MongoDB update keyed by order, customer, and prior status.
- Treat an already-paid replay as a successful no-op, while rejecting missing orders and illegal source states.
- Make malformed, successful, and failed deliveries terminate through mutually exclusive NACK, ACK, and retry-then-NACK paths.
- Persist outgoing intent with a transactional outbox instead of relying on `DB commit → publish`.
- Put the final stock constraint in the stock database; a distributed lock may reduce contention but does not replace a conditional update.
- Model reservation as `RESERVED → CONFIRMED | RELEASED` and reconcile stuck states.
- Use retries only for transient failures; keep exhausted work in a reviewable isolation path.

The first three items are implemented and tested in the independent reconstruction.
The outbox, stock reservation, reconciliation, and operational hardening items remain
design targets. None of these choices is claimed as a past production feature.

## Verification

The current external-service-free test slice verifies:

1. first delivery performs one legal order-state transition;
2. sequential and concurrent replays converge to one changed result;
3. the MongoDB filter includes order ID, customer ID, and prior status;
4. non-paid events and illegal source states do not change the order;
5. success, malformed input, and handler failure never produce both ACK and NACK.

```bash
cd internal/order
go test -count=1 -race -vet=off \
  ./adapters ./app/command ./domain/order ./infrastructure/consumer
```

This proves order-state idempotency, not durable event-level deduplication. A stable
provider event ID, unique Inbox record, crash injection after commit, and downstream
side-effect tests remain outside the completed slice.

## What I Would Change Today

The implementation order is deliberately narrow:

1. introduce a stable provider event ID and unique Inbox when processing gains additional side effects;
2. add the transactional outbox for order creation and event publication;
3. redesign stock reservation and concurrent decrement;
4. add crash injection, reconciliation, replay tooling, and operational metrics.

## Evidence Boundary

This case study is based on professional backend experience. The accompanying `GOrder` codebase is an independent, de-identified reconstruction and is not employer production source code. Only the first three items under **Professional repair** describe the incident's repair principles. The implemented payment-redelivery slice is evidence of present-day reconstruction work, not evidence that the same code existed in a former production system. Outbox, Inbox, stock reservation, and reconciliation remain explicit future work unless linked code and tests prove otherwise.

