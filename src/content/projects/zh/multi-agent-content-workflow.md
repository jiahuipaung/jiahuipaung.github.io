---
title: "Multi-Agent Content Workflow"
tagline: "参与 Crypto 内容生产多 Agent 工作流，并在后续独立实现中探索选题与写作两阶段解耦、确定性规则审计、渐进式质量闸门与反馈修订闭环。"
period: "2026"
role: "后端与 Agent 开发实习生"
category: "agent"
status: "shipped"
stack: ["Go", "Python", "CrewAI Flow", "Agent Memory"]
featured: true
order: 4
---

## 核心问题

多阶段内容生产同时涉及规划、检索、写作和评审。语言模型本身是概率性的，单纯堆砌更多 Agent 并不会自动带来可靠性。真正的工程问题是：**如何用确定性代码管住状态、契约、预算、重试和终止条件，而让模型只做真正需要语义理解的工作。**

## 系统边界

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

## 关键设计取舍

- **两阶段解耦**：将 Brief 准入与正式文章生成拆开，不合格选题在进入高成本写作阶段前就被拦下。
- **检索与生成隔离**：通过结构化数据工具渠道获取实时事实，避免写作节点无约束搜索或依赖模型记忆编造。
- **确定性审计优先于语义裁判**：把能用规则稳定判断的约束留在确定性审计层；只将低分或有争议的维度送进语义 Judge，并在有界重试内保留历史最优版本而非盲目覆盖。
- **可验证的记忆闭环**：把历史失败经验检索注入 Prompt 避免重复踩坑，同时坚持把 Memory 当作需要对照评测的功能，而不是“存了表就算生效”。

## 边界说明

本文基于去敏后的工程经历与独立重建实现整理，不包含雇主源码；本地测试用于验证确定性控制流与状态边界，不代表线上生产规模或成本指标。
