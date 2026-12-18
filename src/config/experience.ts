import type { Lang } from '@/i18n/ui';

export interface ExperienceItem {
  id: string;
  period: string;
  org: Record<Lang, string>;
  role: Record<Lang, string>;
  team?: Record<Lang, string>;
  summary: Record<Lang, string>;
}

export interface EducationItem {
  id: string;
  period: string;
  school: Record<Lang, string>;
  degree: Record<Lang, string>;
}

export interface OpenSourceItem {
  name: string;
  repo: string;
  url: string;
  role: 'maintainer' | 'contributor';
  language: string;
  summary: Record<Lang, string>;
  links?: Array<{ label: Record<Lang, string>; url: string }>;
}

export const EXPERIENCE: ExperienceItem[] = [
  {
    id: 'bybit',
    period: '2026.05 — 2026.08',
    org: { zh: 'Bybit', en: 'Bybit' },
    role: { zh: '后端与 Agent 开发实习生', en: 'Backend & AI Agent Intern' },
    team: { zh: 'ToC Growth', en: 'ToC Growth' },
    summary: {
      zh: '参与全球Top交易所的搜索系统从 Algolia 到 Elasticsearch 的平滑迁移，支持全球20+站点的搜索服务，覆盖 SDK 兼容、双写同步与灰度双读校验；同时参与Crypto Wiki 多 Agent 内容生产系统，以支持CEX的SEO优化。',
      en: 'Worked on migrating the global search platform from Algolia to Elasticsearch (SDK compatibility, dual-write sync, and shadow read evaluation), and built backend workflow orchestration for a multi-agent content production system.',
    },
  },
  {
    id: 'qiniu',
    period: '2025.12 — 2026.03',
    org: { zh: '七牛云', en: 'Qiniu Cloud' },
    role: { zh: '后端开发实习生', en: 'Backend Intern' },
    team: { zh: '大模型推理平台', en: 'LLM Inference Platform' },
    summary: {
      zh: '参与 AIGC MaaS 大模型推理平台建设，涵盖体验期访问限流治理、多渠道负载均衡与多模态异步生成任务（Sora、Kling、Vidu 等）的统一接入与调度。',
      en: 'Contributed to the AIGC MaaS inference platform, covering trial-access rate limiting, multi-channel routing, and unified async orchestration for multimodal generation models (Sora, Kling, Vidu).',
    },
  },
  {
    id: 'flashcat',
    period: '2025.10 — 2026.01',
    org: { zh: 'Flashcat', en: 'Flashcat' },
    role: { zh: '后端开发实习生', en: 'Backend Intern' },
    team: { zh: '可观测性平台', en: 'Observability Pipeline' },
    summary: {
      zh: '参与 Go 日志与可观测性数据采集管道 fc-stash 研发，涵盖 VictoriaLogs / Apache Doris 等 Sink 写入与统一批处理框架重构、Regexp/Grok 解析引擎优化等。',
      en: 'Worked on fc-stash, a Go observability and log ingestion pipeline — implementing VictoriaLogs and Apache Doris sinks, refactoring the unified batch processor, optimizing Regexp/Grok engines, and upgrading Kafka 4.0 support.',
    },
  },
  {
    id: 'tplink',
    period: '2023.07 — 2025.03',
    org: { zh: 'TP-Link', en: 'TP-Link' },
    role: { zh: '后端开发工程师（全职）', en: 'Backend Engineer' },
    team: { zh: '系统部', en: 'Systems Dept.' },
    summary: {
      zh: '基于 Go 参与物联平台分布式订单与支付系统研发，支撑云存储、流量卡等虚拟商品销售与订阅业务，覆盖 DDD 微服务拆分、并发库存控制与高可靠消息支付链路。',
      en: 'Built Go distributed order and payment microservices for virtual-product sales and subscriptions on an IoT platform, covering DDD service boundaries, concurrent inventory control, and reliable payment messaging.',
    },
  },
];

export const EDUCATION: EducationItem[] = [
  {
    id: 'um-msc',
    period: '2025.08 — 2027.06',
    school: { zh: '澳门大学', en: 'University of Macau' },
    degree: { zh: '计算机科学 · 硕士', en: 'M.S. in Computer Science' },
  },
  {
    id: 'hust-bsc',
    period: '2019.09 — 2023.06',
    school: { zh: '华中科技大学', en: 'Huazhong University of Science and Technology (HUST)' },
    degree: { zh: '自动化 · 本科', en: 'B.S. in Automation' },
  },
];

export const TECH_STACK: Array<{ label: Record<Lang, string>; items: string[] }> = [
  {
    label: { zh: '语言', en: 'Languages' },
    items: ['Go', 'Python', 'C/C++', 'TypeScript'],
  },
  {
    label: { zh: '云原生与 Infra', en: 'Cloud Native & Infra' },
    items: ['Kubernetes', 'Docker', 'Helm', 'Prometheus', 'OpenTelemetry'],
  },
  {
    label: { zh: '存储与中间件', en: 'Data & Middleware' },
    items: ['Kafka', 'RabbitMQ', 'Redis', 'PostgreSQL', 'MySQL', 'MongoDB', 'Elasticsearch'],
  },
  {
    label: { zh: 'AI & Agent', en: 'AI & Agent' },
    items: ['Agent Workflows', 'Agent Memory', 'RAG', 'MCP & Tool Use'],
  },
];

export const OPEN_SOURCE: OpenSourceItem[] = [
  {
    name: 'InftyAI/llmaz',
    repo: 'InftyAI/llmaz',
    url: 'https://github.com/InftyAI/llmaz',
    role: 'contributor',
    language: 'Go / Kubernetes',
    summary: {
      zh: '参与 Kubernetes 大模型推理平台的模型分发与 CRD 生态模块，推进 Dragonfly P2P 分发集成方案，加速镜像分发。',
      en: 'Contributed to model distribution and CRD samples on this Kubernetes LLM inference platform, working on a Dragonfly P2P integration proposal and fixing OpenModel CRD alignment.',
    },
  },
  {
    name: 'alibaba/higress',
    repo: 'alibaba/higress',
    url: 'https://github.com/alibaba/higress',
    role: 'contributor',
    language: 'Go',
    summary: {
      zh: '参与 AI Native API 网关的 ai-proxy 插件模块，向上游贡献七牛云 AI Provider 适配支持。',
      en: 'Contributed to the ai-proxy plugin module in Higress AI Gateway, submitting upstream Qiniu AI provider integration.',
    },
  },
  {
    name: 'JosssphZhou/poki',
    repo: 'JosssphZhou/poki',
    url: 'https://github.com/JosssphZhou/poki',
    role: 'contributor',
    language: 'TypeScript / MCP',
    summary: {
      zh: '开源的 iPhone Agent，通过它可以直接操作你的手机，我主要参与 iOS 设备控制 MCP Agent 的远程连接模块',
      en: 'Contributed to the remote connection module of this iOS MCP agent, fixing Bonjour host recovery after LAN address changes.',
    },
  },
];
