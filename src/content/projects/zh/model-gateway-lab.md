---
title: "Model Gateway Lab"
tagline: "模型调用超时后，任务究竟失败了，还是已经在供应商端执行？基于 Go 的异步 AI 生成任务控制面，处理幂等提交、未知结果对账和故障恢复。"
period: "2026"
role: "个人独立 Clean-Room 项目"
category: "backend"
status: "active"
stack: ["Go", "PostgreSQL", "Docker"]
repo: "https://github.com/jiahuipaung/model-gateway-lab"
featured: true
order: 1
---

## 核心问题

模型网关不只是 HTTP 转发代理：上游 Provider 在请求格式、流式返回、长时异步任务、限流与失败语义上差异很大。真正棘手的是隐藏在“调一次模型 API”背后的失败窗口——客户端重试、Worker 宕机、上游已受理但响应超时、重复投递与最终对账。

## 系统边界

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

## 关键状态机：`UNKNOWN`

核心状态是 `UNKNOWN`——请求已发出，但网关无法证明上游 Provider 是否已受理：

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

把 `UNKNOWN` 当成普通失败直接重试，会导致重复生成和重复计费；当成成功则会让任务永远卡死。

## v1 验证的核心机制

- 相同的 `Idempotency-Key + 请求摘要` 只创建一条任务；同 Key 不同载荷直接拒绝。
- Worker 租约过期后，其他 Worker 可安全接管未完成任务。
- “远端已受理但响应丢失”显式转入 `UNKNOWN`，交由对账器（Reconciler）收敛，而不是盲目重试。
- 终态结果通过持久化 Outbox 与稳定事件 ID 向外投递。
- 使用可编程 Mock Provider 在本地 Docker 环境复现全部故障窗口，不依赖付费密钥。

## 边界说明

本项目是基于模型平台工程中常见分布式问题所做的独立 clean-room 实现，不包含任何雇主源码、内部接口、数据模型或历史提交记录。
