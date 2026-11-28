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
| 视觉特效 | `src/components/Ambient.astro`（首页/列表/文章各不同，见下方专节） |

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

## 视觉特效（用户专门挑的，别随手删）

首页和文章页有「呼吸纸面 + 鼠标柔光跟随」，列表页有「等高线」。这是用户在特效实验室里
对比后选定的风格——**安静精致**：低对比、慢节奏、只在细节处动。

| 页面 | 背景 | 鼠标柔光 |
| --- | --- | --- |
| 首页 `index.astro` | 呼吸纸面 | 有 |
| 全部笔记 `notes/index.astro` | 等高线 | 无 |
| 文章页 `NoteLayout.astro` | 呼吸纸面 | 有 |
| 关于 / 搜索 | 无 | 无 |

实现全在 `src/components/Ambient.astro`，页面里这样开启：

```astro
<Ambient slot="ambient" background="paper" trail />
<Ambient slot="ambient" background="contour" />
```

自动降级（都已实现，别改掉）：

- `prefers-reduced-motion: reduce` → 背景静止、柔光直接移除
- `max-width: 640px` → 停掉背景动画（省电）
- 触摸设备（`hover: none`）→ 不加载柔光

特效层是 `position: fixed; z-index: -1`，配合 `body { background: transparent }`
和 `html { background: var(--paper) }`。**动其中一个，另一个必须一起改**，
否则要么底色穿帮，要么特效被盖住。

调参位置：

| 想改 | 改哪 |
| --- | --- |
| 背景冷暖色 | `global.css` 的 `--ambient-warm` / `--ambient-cool` |
| 呼吸快慢 | `@keyframes ambient-breathe` 的 `34s` |
| 等高线浓淡 | `Ambient.astro` 里的 `rgba(..., 0.07)` |
| 柔光大小/浓度 | `global.css` 的 `.ambient-glow`（340px / 17%） |

## 用户说「改了没生效」怎么办

按这个顺序查，**不要急着重写代码**：

1. **GitHub Pages 给 HTML 设了 10 分钟缓存**（`Cache-Control: max-age=600`）。
   九成情况是缓存 → 让用户按 `Ctrl + Shift + R` 强刷。
2. 让用户打开 `?fxdebug=1`（如 `https://ljjer.github.io/notes/hello-note/?fxdebug=1`），
   左下角会显示：构建时间、是否 reduced-motion、鼠标精度、特效层是否存在。
   - 「构建时间: 无 meta」→ 拿到的是缓存
   - 「减少动态效果: 开」→ 系统把动画关了，让用户去 Windows 设置里打开
3. 只有这两条都排除了，才动代码。

## 本地草稿页 `/lab/`

`src/pages/lab.astro` 是特效实验室，**被 `.gitignore` 排除，不会上线**，
只用来本地对比各种拖尾和背景。`dist/lab/` 会出现但仓库里没有——这是正常的。
不要把它提交进仓库，除非用户要求。

## 不要做的事

- 不要动 `src/content/notes/` 里那三篇示例（hello-note、markdown-cheatsheet、note-taking-method），除非用户要求删
- 不要改 `astro.config.mjs` 的 `site`（除非用户换域名）
- 不要把 `inbox/` 里的原始文件提交进仓库（`.gitignore` 已排除）
- 不要把 `src/pages/lab.astro` 提交进仓库（本地草稿，用户没打算公开）
- **不要随手删掉 `<Ambient>` 那几行**——那是用户对比后选定的，要改先问
- 不要用 Playwright 访问外网（这台机器代理会拦住），本机预览用 HTTP 抓取即可

## 常用命令速查

```powershell
$env:PATH = "F:\nvm\v24.21.0;$env:PATH"   # Node 24

npm run build                              # 构建（含 Pagefind 搜索索引）
node scripts/serve.mjs preview 4321        # 起预览并打开浏览器
node scripts/serve.mjs dev 4321            # 写作模式（热更新，无搜索）

git add -A && git commit -m "..." && git push   # 发布
```

`发布.cmd` / `看笔记.cmd` 是给用户双击用的封装，内含 Node 24 路径与推送重试，
AI 一般直接用上面的命令就行。

## 验证工作流的习惯

改完不要只说「应该没问题」。这个站每次改动都用无头浏览器核过：

```powershell
# 起一个独立调试端口，别占用户的 4321
& "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" `
  --headless=new --remote-debugging-port=9229 --user-data-dir=$env:TEMP\edgecheck about:blank
```

然后用 CDP 检查：页面 200、关键元素存在、`canvas.getImageData` 有没有真的画东西、
`document.documentElement.scrollWidth` 有没有横向溢出、控制台有没有报错。
`Playwright` 那条路被代理挡住，用 CDP 直连。

注意：同一台机器上 `Emulation.setEmulatedMedia` 会残留，
测完 reduced-motion 记得复位，否则下一轮会误判成「特效不动」。