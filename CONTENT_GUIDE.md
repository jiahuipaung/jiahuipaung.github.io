# 内容维护与部署指南（CONTENT_GUIDE）

本站基于 **Astro 5 + Tailwind CSS v4 + React Islands + MDX + Pagefind** 构建，采用零服务器静态生成（SSG），推送至 GitHub 即可通过 Vercel 自动部署。

---

## 一、常用命令

```bash
pnpm dev        # 启动本地开发预览（http://localhost:4321）
pnpm check      # 运行 TypeScript 与 Astro 类型检查
pnpm build      # 完整构建：类型检查 + 静态构建 + Pagefind 全文搜索索引
pnpm preview    # 预览构建产物（含完整 Pagefind 全文搜索）
```

---

## 二、日常内容更新入口

### 1. 个人信息、邮箱、PDF 简历与评论区
编辑 [`src/config/site.ts`](src/config/site.ts)：
- 填写 `links.email` 后，页脚、About 页以及 `⌘K` 命令面板的“复制邮箱”会自动启用。
- 将 PDF 简历放到 `public/resume.pdf` 并将 `links.resumePdf` 设为 `'/resume.pdf'`，About 页会自动显示下载按钮。
- 如需开启基于 GitHub Discussions 的零服务器评论区，在 `giscus` 字段填入从 [giscus.app](https://giscus.app/zh-CN) 获取的参数并将 `enabled` 改为 `true`。

### 2. 学历、工作 / 实习经历、技术栈与开源贡献
编辑 [`src/config/experience.ts`](src/config/experience.ts)：
- `TIMELINE`：在数组顶部新增对象即可更新最新实习或全职经历（首页与 About 页自动同步）。
- `TECH_STACK`：维护按领域分组的技术栈矩阵。
- `OPEN_SOURCE`：记录你主导维护的开源仓库或向社区提交的代表性 PR。

### 3. 新增技术文章或轻量笔记
在 `src/content/writing/zh/` 下新建 `.md` 或 `.mdx` 文件（文件名即 URL slug，建议英文短横线命名，如 `mcp-protocol-deep-dive.md`）：

```markdown
---
title: "文章标题"
date: 2026-05-01
excerpt: "一两句话摘要，会显示在列表、RSS 和 SEO 卡片中"
tags: ["Agent", "Backend"]
kind: "article"           # article（深度长文）或 note（轻量笔记）
series: "agent-systems"   # 可选：backend-engineering / agent-systems / ai-infra
seriesOrder: 3            # 可选：在专题中的顺序编号
featured: false
draft: false              # 设为 true 时不会发布到线上
---
```

**双语规则**：
- 如想提供英文版，在 `src/content/writing/en/` 下新建**同名文件**即可自动关联。
- 如果暂时不翻译，英文站会自动优雅展示中文原文并给出提示，不会出现 404。

### 4. 新增项目 Case Study
复制 `src/content/projects/zh/_template-case-study.md` 为新文件名（如 `my-agent-project.md`），删掉 `draft: true` 即可发布。支持直接用 ` ```mermaid ` 绘制系统架构图。

### 5. 更新生活随笔与阅读清单
- 随笔 / 月度复盘：在 `src/content/life/zh/`（可选同步 `en/`）新建 `.md` 文件。
- 阅读与观影清单：在 [`src/config/life.ts`](src/config/life.ts) 的 `READING_SHELF` 数组中追加条目。

---

## 三、GitHub Pages 自动部署与自定义域名

1. 本仓库已通过 [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) 接入 **GitHub Pages**，推送至 `main` 分支后自动执行 `pnpm run build`（含类型检查、静态生成与 Pagefind 索引）并发布至 `https://jiahuipaung.github.io`。
2. 如后续购买自定义域名，在 GitHub 仓库 **Settings → Pages → Custom domain** 填入域名，同时在 `public/CNAME` 写入域名，并把 `astro.config.mjs`、`src/config/site.ts` 中的 `site` / `url` 以及 `public/robots.txt` 中的 `Sitemap:` 地址同步改为你的正式域名即可。
