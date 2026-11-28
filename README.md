# 拾记 · 个人笔记站

线上地址：<https://ljjer.github.io/>

用 Astro 构建的静态笔记站。Markdown 写作、Git 版本管理、GitHub Pages 托管、Pagefind 全文搜索。
没有数据库，没有后台，没有框架运行时——构建产物就是一堆静态文件。

## 特性

- **Markdown 写作**：一篇笔记 = 一个 `.md` 文件，frontmatter 驱动分类、标签、精选。
- **亮 / 暗主题**：默认跟随系统，可手动切换并记忆；代码高亮也是双主题。
- **阅读体验**：右侧页内目录、阅读时长、新旧篇导航、表格与图片自适应。
- **导航**：首页精选 + 分类概览 + 最近更新；「全部笔记」按分类分组。
- **搜索**：Pagefind 在构建时生成索引，纯静态、离线可用、支持中文。
- **订阅与 SEO**：RSS、sitemap、canonical、404 页。
- **零客户端框架**：除主题切换按钮和搜索页外，没有额外 JS。

## 环境要求

- **Node ≥ 22.23.4**（Astro 7 的硬性要求，低于这个版本会直接拒绝启动；建议 Node 24 LTS）
- npm ≥ 10

仓库里有 `.nvmrc`，装了 nvm 的话直接：

```bash
nvm use 24
```

## 快速开始

```bash
npm install
npm run dev       # 本地开发 http://localhost:4321
npm run build     # 构建到 dist/（含搜索索引）
npm run preview   # 预览构建结果
```

> 注意：搜索页的索引只在 `build` 之后才存在，`npm run dev` 下搜索页会显示提示，这是正常的。

## 目录结构

```
├─ src/
│  ├─ consts.ts            # 站点名称、简介、作者——先改这里
│  ├─ content.config.ts    # 笔记的 frontmatter 字段定义
│  ├─ content/notes/       # ← 笔记都放这里，一个 md 一篇
│  ├─ components/          # Header / Footer / Toc / NoteRow
│  ├─ layouts/
│  │  ├─ Base.astro        # <html> 骨架、主题初始化、meta
│  │  └─ NoteLayout.astro  # 文章页：标题区、目录、正文、翻页
│  ├─ lib/notes.ts         # 取数据、分类分组、阅读时长、日期格式化
│  ├─ pages/
│  │  ├─ index.astro       # 首页
│  │  ├─ notes/index.astro # 全部笔记（按分类分组）
│  │  ├─ notes/[...slug].astro  # 文章详情
│  │  ├─ search.astro      # 搜索
│  │  ├─ about.astro       # 关于
│  │  ├─ rss.xml.ts        # RSS
│  │  └─ 404.astro
│  └─ styles/global.css    # 全站样式，一个文件
├─ inbox/                  # ← 收件箱：把 Word / md / txt 丢这里
│  └─ 已处理/              # 转换完的原文件归档
├─ scripts/inbox.mjs       # 收件箱转换脚本
├─ public/                 # favicon、笔记图片等原样拷贝的静态资源
├─ 收笔记.cmd              # 转换 inbox + 起预览
├─ 发布.cmd                # 提交并推送
├─ 看笔记.cmd              # 构建 + 预览（搜索可用）
└─ astro.config.mjs        # site 地址、sitemap、代码高亮
```

## 写一篇新笔记

在 `src/content/notes/` 下新建 `.md` 文件，开头写 frontmatter：

```markdown
---
title: 笔记的标题
description: 一句话摘要，会出现在首页卡片、搜索结果和 RSS 里
date: 2026-11-27
category: 随笔
tags: [写作, 工具]
featured: false
---

正文从这里开始。用 `##` 和 `###` 做小标题，它们会自动进入右侧目录。
```

### frontmatter 字段

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `title` | 是 | 标题 |
| `date` | 是 | 写作日期，`YYYY-MM-DD`，决定排序和 RSS 时间 |
| `description` | 否 | 摘要，影响首页卡片、搜索结果、RSS |
| `updated` | 否 | 修订日期，文章页显示「更新于」 |
| `category` | 否 | 分类，默认「随手记」；决定它归到哪一组 |
| `tags` | 否 | 标签数组，显示在文章头部和全部笔记页 |
| `draft` | 否 | `true` 时只在 `npm run dev` 下可见，构建时剔除 |
| `featured` | 否 | `true` 时出现在首页「精选」 |

### 文件名就是 URL

`src/content/notes/my-first-note.md` → `/notes/my-first-note/`

中文文件名也能用（GitHub Pages 已验证支持），只是链接会被编码成 `%E4%B8%AD...`，
分享时不如英文短横线清爽。

## 用 Word 写笔记（收件箱）

不想碰 Markdown 的话走这条路：

1. 把 `.docx` / `.md` / `.txt` 丢进 `inbox/`
2. 跟 AI 说一声「收了」「把 inbox 里的转了」
3. AI 负责：转换 → 检查结构 → 重排标题和代码块 → 启动预览
4. 你看完说「可以」，AI 再发布；不满意就继续改

为什么不是全自动脚本：Word 里的编号列表、整行加粗，机器分不清哪些是标题。
脚本只能机械翻译，会转出一长串编号条目。结构判断交给人更靠谱，
自动转换器（`scripts/inbox.mjs`）留作 AI 的第一道粗加工。

| 处理 | 谁负责 |
| --- | --- |
| 提取文字、表格、图片 | 脚本 |
| 判断哪句是小标题、怎么分层 | AI |
| 决定分类、标签、摘要 | AI（你可以指定） |
| 发布 | AI 或你双击 `发布.cmd` |

### 想自己写 Markdown 的话

| 双击 | 作用 |
| --- | --- |
| 看笔记.cmd | 构建并预览（含搜索） |
| 发布.cmd | 提交并推送，有 Y/N 确认 |

两个脚本都写死了 Node 24 的路径，不用管 `nvm use`。

## 视觉特效

首页和列表页各有一层很淡的动态背景，文章页保持干净（读长文时不打扰）。

| 页面 | 效果 | 实现 |
| --- | --- | --- |
| 首页 | 呼吸纸面 + 鼠标柔光跟随 | 纯 CSS 渐变 / 一个跟随光晕 |
| 全部笔记 | 等高线（缓慢起伏） | Canvas，透明度 7% |
| 文章页 / 搜索页 / 关于页 | 无 | — |

都写在 `src/components/Ambient.astro` 里，页面这样开启：

```astro
<Ambient slot="ambient" background="paper" trail />   <!-- 首页 -->
<Ambient slot="ambient" background="contour" />       <!-- 列表页 -->
```

不想要了就删掉那一行。自动降级：系统开「减少动态效果」时全部静止，
`max-width: 640px` 时停掉背景动画，触摸设备不加载鼠标拖尾。

调参位置：颜色在 `global.css` 的 `--ambient-warm` / `--ambient-cool`；
等高线透明度在 `Ambient.astro` 里的 `rgba(..., 0.07)`。

## 改站点信息

打开 `src/consts.ts` 改这几项：

```ts
export const SITE = {
  title: '拾记',                 // 站点名，显示在顶栏和页脚
  tagline: '一个安静的个人笔记站', // 首页大标题
  description: '...',            // 首页简介、RSS 描述
  author: '我',
  email: '',                     // 留空则「关于」页显示备用文案
  github: '',                    // 填了会在页脚出现 GitHub 链接
};
```

改完记得同步 `astro.config.mjs` 里的站点地址（见下一节）。

## 部署到 GitHub Pages

站点是纯静态的，托管免费。仓库里已经配好 `.github/workflows/deploy.yml`。

### 步骤

1. 在 GitHub 新建仓库，**名字必须是 `LJJer.github.io`**（即 `<用户名>.github.io`）。
2. 本项目已经在本地初始化好仓库、配好了 remote，直接推：

   ```bash
   git push -u origin main
   ```

3. 打开仓库 **Settings → Pages**，把 **Source** 设为 **GitHub Actions**。
4. 之后每次改完笔记 `git push`，Actions 会自动构建并发布，一两分钟上线。

站点地址：<https://ljjer.github.io/>

### 站点地址

`astro.config.mjs` 用环境变量 `SITE_URL`，没有就用 `https://ljjer.github.io`。
上面的工作流会自动传入同一个地址，不用手改。

如果要用**自定义域名**：在 `public/` 下放一个 `CNAME` 文件（内容是你的域名），
并在仓库 Variables 里设置 `SITE_URL=https://你的域名`。

### ⚠️ 关于仓库名（重要）

本模板的所有链接都是从站点根路径 `/` 开始的。所以：

- ✅ 仓库名 = `<用户名>.github.io`（用户站，根路径）
- ✅ 绑定自定义域名（根路径）
- ❌ 仓库名随便取（会变成 `<用户名>.github.io/仓库名/` 子路径），此时全站链接和搜索会 404

如果想用子路径，需要额外做三件事：在 `astro.config.mjs` 设 `base: '/仓库名/'`、
把所有以 `/` 开头的内链加上前缀、以及改写搜索结果的跳转地址。改动零散，建议先用根路径跑通。

## 常见问题

**`npm run dev` 启动失败，提示 Node 版本不支持**
Astro 7 要求 Node ≥ 22.23.4。用 `nvm use 24`（或 `nvm install 24`）。

**搜索页在开发模式下没结果**
搜索索引由 `pagefind` 在 `build` 之后生成。先 `npm run build && npm run preview` 再试。

**写了一半想先放着**
frontmatter 里加 `draft: true`，本地能看到，推上去不会发布。

**`git push` 提示连不上 github.com / Connection was reset**
**代理软件开着不代表 git 走了代理**：Windows 的「系统代理」只有主动读取它的程序才生效，
git 不读，所以 git 一直是直连。直连 github.com 在国内时通时不通，这就是"网络时断时续"的原因。

本仓库已经给 git 单独配了代理（存在 `.git/config`，不进版本库）：

```bash
git config --local --get "http.https://github.com.proxy"   # 查看当前值
git config --local "http.https://github.com.proxy" "http://127.0.0.1:7897"  # 配代理
git config --local --unset "http.https://github.com.proxy" # 改回直连
```

`发布.cmd` 会自动在「直连 / 代理」之间重试三次，一般不用手动处理。

**想换配色 / 字体**
都在 `src/styles/global.css` 顶部的 `:root` 和 `html[data-theme='dark']` 里，改 CSS 变量即可。

## 可以继续加的东西

- 分类独立页面（`/category/[name]/`）与标签页（现在只有分组锚点）
- 评论（Giscus，接 GitHub Discussions，纯静态友好）
- 数学公式（KaTeX）与 Mermaid 图表
- 图片优化（Astro 的 `<Image>` 组件 + `src/assets/`）
- 按年归档页、阅读进度条、上一篇/下一篇跨分类串联

## 技术栈

| | |
| --- | --- |
| 框架 | Astro 7（静态输出，默认零 JS） |
| 内容 | Content Collections + Markdown/MDX |
| 搜索 | Pagefind 1.6（构建时索引，WASM 查询） |
| 样式 | 手写 CSS，约 1000 行，无框架 |
| 部署 | GitHub Actions → GitHub Pages |