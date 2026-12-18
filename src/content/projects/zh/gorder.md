---
title: "GOrder"
tagline: "串起下单、库存校验、Stripe 支付回调到履约的 Go 微服务项目。重点处理支付消息重复到达、订单状态并发更新和消费失败重试。"
period: "2025 — 2026"
role: "独立脱敏重建项目"
category: "backend"
status: "active"
stack: ["Go", "gRPC", "MongoDB", "MySQL", "RabbitMQ", "Stripe"]
repo: "https://github.com/jiahuipaung/gorder"
featured: true
order: 2
---

## 核心问题

一次完整下单横跨订单状态、库存扣减、支付确认、消息队列与履约，无法放进同一个本地事务。在至少一次投递（at-least-once）与进程随时可能崩溃的前提下，核心问题是如何让同一条支付事件重复到达时，业务状态依然收敛到唯一正确结果。

## 系统边界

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

## 典型故障窗口

```text
收到 payment-succeeded
→ 提交本地业务事务
→ ACK 之前进程崩溃
→ Broker 重新投递
→ 若缺少业务幂等保护，消费者会重复执行履约副作用
```

## 设计与已验证部分

- **条件状态转换**：`waiting_for_payment -> paid` 通过带订单 ID、客户 ID 和前置状态的单次条件更新保护；已支付重放作为安全 no-op 返回，非法前置状态直接拒绝。
- **互斥投递路径**：畸形消息、消费成功、消费失败分别走互斥的 NACK、ACK 和退避重试后入死信队列（DLQ）路径，避免同时 ACK 与 NACK。
- **并发库存与 Outbox 路线**：最终库存约束落在数据库原子条件更新而非仅靠分布式锁；Transactional Outbox、独立 Inbox 去重表与库存预留对账作为后续独立实验范围推进。

## 边界说明

本仓库为基于过往交易后端经验的独立脱敏重建项目，不包含任何前雇主生产代码。已实现的支付重放与并发测试证明当前重建切片的正确性，不作为历史线上指标声明。
