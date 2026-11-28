# 给 AI 的说明

> 这份文件是「交接文档」。任何新会话，先读这一页，就能接手这个笔记站。

## 这是什么项目

F:\笔记 是一个用 **Astro 7** 构建的个人静态笔记站，部署在 GitHub Pages。

| | |
| --- | --- |
| 线上地址 | https://ljjer.github.io/ |
| 仓库 | https://github.com/LJJer/LJJer.github.io |
| 笔记目录 | `src/content/notes/`，一篇一个 `.md` |
| 收件箱 | `inbox/`，用户把 Word / txt 丢这里 |
| 站点信息 | `src/consts.ts`（站名、简介、作者） |

## 环境（必须注意）

1. **Node 必须用 24**，默认的 22.23.0 会被 Astro 7 拒绝。
   每条命令前加：`$env:PATH = "F:\nvm\v24.21.0;$env:PATH"`（PowerShell）
2. **端口 4321 同一时间只能有一个预览**。Astro 7 会拒绝重复启动。
   起服务前先检查，已有服务就直接开浏览器。
3. **`github.com` 时通时不通，而且代理软件开着也没用**——Windows 的"系统代理"
   只有主动读取它的程序才生效，git 不读。所以要么给 git 单独配代理，要么就靠重试：

   ```powershell
   # 查看当前配置（空 = 直连）
   git config --local --get "http.https://github.com.proxy"

   # 配上代理（本仓库已配）
   git config --local "http.https://github.com.proxy" "http://127.0.0.1:7897"
   ```

   判断哪条路能用：

   ```powershell
   git -c "http.https://github.com.proxy=" ls-remote --heads origin       # 直连
   git -c "http.https://github.com.proxy=http://127.0.0.1:7897" ls-remote --heads origin  # 代理
   ```

   `发布.cmd` 已经内置了「直连 → 代理 → 直连」三次重试，通常不用手动管。
   如果三条都失败，告诉用户开代理或检查网络，不要反复重试几十次。
4. 中文文件名可以直接做 URL，GitHub Pages 已验证支持。

## 任务：把 inbox 里的文件变成笔记

### 第一步：粗加工

```powershell
$env:PATH = "F:\nvm\v24.21.0;$env:PATH"
cd F:\笔记
node scripts/inbox.mjs
```

它会：转换 docx/md/txt → 写入 `src/content/notes/` → 把原文件移到 `inbox/已处理/` →
顺便做结构体检（有问题会打印 ⚠ 提示）。

### 第二步：审稿（关键，不要跳过）

脚本只会机械翻译，**必须人工检查**下面这些：

- [ ] 标题层级对不对？Word 里的「编号 + 整行加粗」常常其实是标题，脚本认不出来
- [ ] 有没有空章节（两个标题紧挨着）
- [ ] 代码、命令、payload 是否收进了代码块（```）
- [ ] 长串列表是否该拆成小节
- [ ] 有没有丢内容
- [ ] `category` 和 `tags` 是否合适
- [ ] `description` 有没有写（会出现在首页卡片和搜索结果里）

发现结构乱就整篇重排，不要在小地方打补丁。

### 第三步：本地验证

```powershell
npm run build          # 应该看到 /notes/<文件名>/index.html
node scripts/serve.mjs preview 4321
```

浏览器打开 `http://localhost:4321/notes/<文件名>/`，确认：
目录项数量合理、代码块渲染正常、表格没坏、图片能显示。

### 第四步：等用户确认再发布

```powershell
git add -A
git commit -m "笔记：<标题>"
git push
```

**未经用户明确同意不要推送**，除非用户当次就说了「直接发布」。

## 笔记格式约定

```markdown
---
title: "标题"
description: "一句话摘要"
date: 2026-11-28
category: "安全"
tags: [SQL注入, Web安全]
---

正文。用 ## 和 ### 做小标题，它们会进右侧目录。
```

| 字段 | 说明 |
| --- | --- |
| `title` | 必填 |
| `date` | 必填，`YYYY-MM-DD`，默认用转换当天 |
| `description` | 强烈建议写，影响卡片、搜索、RSS |
| `category` | 归类用，尽量复用已有分类 |
| `tags` | 数组，2～3 个即可 |
| `featured` | `true` 会进首页精选 |
| `draft` | `true` 只在本地可见，不发布 |

**已有的分类**：随笔、工具、方法、安全。新增分类前先想想能不能归进去。

**文件名决定网址**：`src/content/notes/sql注入.md` → `/notes/sql注入/`。
用中文没问题，但保持简短。

## 不要做的事

- 不要动 `src/content/notes/` 里那三篇示例（hello-note、markdown-cheatsheet、note-taking-method），除非用户要求删
- 不要改 `astro.config.mjs` 的 `site`（除非用户换域名）
- 不要把 `inbox/` 里的原始文件提交进仓库（`.gitignore` 已排除）
- 不要用 Playwright 访问外网（这台机器代理会拦住），本机预览用 HTTP 抓取即可

## 常用命令速查

```powershell
$env:PATH = "F:\nvm\v24.21.0;$env:PATH"   # Node 24

npm run build                              # 构建（含 Pagefind 搜索索引）
node scripts/serve.mjs preview 4321        # 起预览并打开浏览器
node scripts/serve.mjs dev 4321            # 写作模式（热更新，无搜索）

git add -A && git commit -m "..." && git push   # 发布
```