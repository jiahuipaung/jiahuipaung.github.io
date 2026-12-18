---
title: "Global Search Infrastructure"
tagline: "参与在线搜索从 Algolia 到 Elasticsearch 的平滑迁移，处理接口兼容、数据同步与结果差异，并推动写链路向 Transactional Outbox 演进。"
period: "2026"
role: "后端开发实习生"
category: "backend"
status: "shipped"
stack: ["Go", "Elasticsearch", "Redis", "Nacos"]
featured: true
order: 3
---

## 核心问题

在业务持续读写的前提下完成搜索引擎从 Algolia 到 Elasticsearch 的迁移。兼容性远不止方法名对齐，还涉及多语言字段展开、schema 差异归一化、filter 语法到 ES DSL 的转换、同步任务不丢失，以及结果相关性回归验证。

## 架构边界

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

## 关键工程决策

- **SDK 兼容层**：封装兼容原接口的 Go SDK 供业务无感切换，统一处理多类索引的 schema 归一化与过滤语法转换。
- **读写灰度与双读验证**：读侧通过动态开关按索引路由并支持 shadow 双读对比查询结果；将“迁移一致性对比”与“搜索相关性评测”拆开分析。
- **从“有重试”到“任务不丢”**：一次预发布故障测试暴露出“事务提交后再投递重试队列”的丢失窗口——一旦中间故障，任务根本没有落盘就无从重试，从而明确了本地事务合并写入 Transactional Outbox + 租约 Worker + 业务版本号防乱序覆盖的演进方向。

## 边界说明

本文为去敏后的工程案例整理，不包含任何雇主源码、内部 schema 或未经公开复核的线上指标。
