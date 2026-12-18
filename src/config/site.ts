export const SITE = {
  brand: 'Javen',
  name: {
    zh: '庞嘉辉',
    en: 'Jiahui Pang',
  },
  tagline: {
    zh: 'Backend · Agent · Infra',
    en: 'Backend · Agent · Infra',
  },
  aboutBio: {
    zh: '我是庞嘉辉（Javen），华科本科，澳大计算机硕士。之前做过支付交易、搜索、可观测性和大模型平台相关的后端系统，目前主要把时间花在 LLM Agent 和 Infra 上，偶尔做一些有意思的开源项目。',
    en: "I'm Jiahui Pang (Javen), B.S. from HUST and currently an M.S. CS student at the University of Macau. Previously worked on payment, search, observability pipeline, and model platform backends. Right now I spend most of my time on LLM Agents and Infra, occasionally contributing to interesting open-source projects and keeping my notes here.",
  },
  title: {
    zh: 'Javen · 庞嘉辉',
    en: 'Javen · Jiahui Pang',
  },
  description: {
    zh: '庞嘉辉（Javen）：Backend · Agent · Infra。',
    en: 'Jiahui Pang (Javen): Backend · Agent · Infra.',
  },
  url: 'https://jiahuipaung.github.io',
  githubUsername: 'jiahuipaung',
  links: {
    github: 'https://github.com/jiahuipaung',
    linkedin: 'https://www.linkedin.com/in/jiahui-pang-510065352/',
    email: 'jiahuipaung@gmail.com',
    // 如需提供公开 PDF 简历，建议去敏手机号后放到 public/resume.pdf 并填 '/resume.pdf'
    resumePdf: '',
  },
  giscus: {
    enabled: false,
    repo: 'jiahuipaung/jiahuipaung.github.io',
    repoId: '',
    category: 'Announcements',
    categoryId: '',
  },
} as const;
