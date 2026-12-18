import type { Lang } from '@/i18n/ui';

export interface SeriesDefinition {
  slug: string;
  title: Record<Lang, string>;
  description: Record<Lang, string>;
}

export const SERIES_LIST: SeriesDefinition[] = [
  {
    slug: 'backend-engineering',
    title: {
      zh: 'Backend',
      en: 'Backend',
    },
    description: {
      zh: 'Go 后端、分布式系统与工程实践。',
      en: 'Go backend, distributed systems & engineering.',
    },
  },
  {
    slug: 'agent-systems',
    title: {
      zh: 'Agent',
      en: 'Agent',
    },
    description: {
      zh: 'Agent 架构、工作流与 Memory 笔记。',
      en: 'Agent architecture, workflows & memory notes.',
    },
  },
  {
    slug: 'ai-infra',
    title: {
      zh: 'Infra',
      en: 'Infra',
    },
    description: {
      zh: '模型平台、推理与基础设施学习记录。',
      en: 'Model platforms, inference & infrastructure notes.',
    },
  },
];

export function getSeriesBySlug(slug: string): SeriesDefinition | undefined {
  return SERIES_LIST.find((s) => s.slug === slug);
}
