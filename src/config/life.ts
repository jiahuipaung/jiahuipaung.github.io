import type { Lang } from '@/i18n/ui';

export interface ShelfItem {
  title: Record<Lang, string>;
  creator: string;
  kind: 'book' | 'drama' | 'paper';
  status: 'in-progress' | 'finished' | 'queued';
  year?: string;
  note: Record<Lang, string>;
}

/**
 * 阅读与观影清单（自由维护）
 * 新增书、论文或剧集时，直接在此追加条目即可。
 */
export const READING_SHELF: ShelfItem[] = [
  {
    title: {
      zh: 'Agent Memory 论文精读清单（arXiv:2512.13564 及 8 篇代表工作）',
      en: 'Agent Memory Paper Reading List (Survey arXiv:2512.13564 + 8 works)',
    },
    creator: 'A-Mem / AtomMem / MemAgent / TA-Mem / AdaMem / MemFactory 等',
    kind: 'paper',
    status: 'in-progress',
    year: '2026',
    note: {
      zh: '沿 Forms × Functions × Dynamics 三维骨架持续跟踪记忆演化与 Memory-RL 方向。',
      en: 'Tracking memory formation, evolution, and Memory-RL along the Forms × Functions × Dynamics taxonomy.',
    },
  },
  {
    title: {
      zh: 'Docker Agent 开源实现源码精读',
      en: 'Docker Agent Open-Source Codebase Study',
    },
    creator: 'docker/docker-agent',
    kind: 'paper',
    status: 'finished',
    year: '2026',
    note: {
      zh: '以 Go 实现的声明式 Agent 运行时为切入口，拆解 7 大组件与 3 个核心机制。',
      en: 'Deconstructed the declarative Go runtime into 7 architectural components and 3 execution mechanisms.',
    },
  },
];
