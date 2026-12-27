# <img src="docs/public/art/cat.png" alt="" width="36"> Jinyan's Notes

[访问个人网站](https://jinyan-miu.github.io/) · [知识库](https://jinyan-miu.github.io/knowledge.html) · [强化学习论文](https://jinyan-miu.github.io/rl-papers/) · [具身智能论文](https://jinyan-miu.github.io/embodied-papers/) · [交互项目](https://jinyan-miu.github.io/projects.html) · [全部笔记](https://jinyan-miu.github.io/archive.html)

我在这里记录强化学习、AI Infra 和分布式训练的学习过程。从一条回答是怎样变成训练信号的，到一个 80 亿参数的模型怎样分到 64 张卡上，两套手册都用具体算例串起算法、源码和实验。

## 学习手册

两套手册各有 23 篇、4 个浏览器实验。可以按目录逐篇读，也可以直接打开第 20 篇调参数。浏览器实验无需 GPU。

| 手册 | 从哪里开始 | 动手实验 | 离线资料 |
| --- | --- | --- | --- |
| [RL Infra 学习手册](https://jinyan-miu.github.io/rl-infra/) | 从[强化学习的最小闭环](https://jinyan-miu.github.io/rl-infra/01-foundations.html)读到[框架选型与对照实验](https://jinyan-miu.github.io/rl-infra/19-comparison.html) | [采样、KV Cache、调度与分池](https://jinyan-miu.github.io/rl-infra/20-labs.html) | [PDF](https://jinyan-miu.github.io/rl-kit/RL-Infra-Guide.pdf) · [资料包](https://jinyan-miu.github.io/rl-kit/RL-Infra-Study-Kit.zip) |
| [Megatron 大模型训练手册](https://jinyan-miu.github.io/megatron/) | 从[一次训练更新](https://jinyan-miu.github.io/megatron/01-training-loop.html)读到[预训练与后训练的衔接](https://jinyan-miu.github.io/megatron/19-post-training.html) | [进程组、流水线、显存与吞吐](https://jinyan-miu.github.io/megatron/20-experiments.html) | [PDF](https://jinyan-miu.github.io/megatron-kit/Megatron-Training.pdf) · [资料包](https://jinyan-miu.github.io/megatron-kit/Megatron-Training-Kit.zip) |

想先试一个小问题，可以在 [PPO 裁剪实验室](https://jinyan-miu.github.io/projects.html#clip) 切换优势的正负，观察裁剪方向如何变化。也可以在 [KV Cache 估算器](https://jinyan-miu.github.io/projects.html#cache) 里改变上下文长度，看看显存需求如何增长。

## 2025–2026 强化学习论文库

[打开论文检索](https://jinyan-miu.github.io/rl-papers/) · [阅读路线](https://jinyan-miu.github.io/rl-papers/README.html) · [49 篇中文导读](https://jinyan-miu.github.io/rl-papers/guide.html) · [五组专题对读](https://jinyan-miu.github.io/rl-papers/reading.html) · [收录范围与来源](https://jinyan-miu.github.io/rl-papers/coverage.html)

本版共 **5,495 条题录**，其中 5,378 条来自 21 个会议，另有 117 条期刊补充。检索页默认显示 3,469 条直接相关记录。将「相关性」切换到「全部范围」，即可检索完整题录。收录依据和覆盖程度因会议而异。

- 按题名、作者或编号搜索，结合年份、出处和主题筛选，结果可导出为 CSV。
- 想看训练系统，可以点「RL Infra」。想在网页和工作簿里定位同一篇论文，可以搜索编号，例如 `R0020`。
- 下载 [Excel 工作簿](https://jinyan-miu.github.io/rl-papers/RL-Papers.xlsx)、[核心 BibTeX](https://jinyan-miu.github.io/rl-papers/core.bib)、[全库 BibTeX](https://jinyan-miu.github.io/rl-papers/papers.bib)、[JSON](https://jinyan-miu.github.io/rl-papers/papers.json) 或 [完整离线资料包](https://jinyan-miu.github.io/rl-papers/RL-Papers-2025-2026.zip)。

## 2025–2026 具身智能论文库

[打开具身检索](https://jinyan-miu.github.io/embodied-papers/) · [总览与统计](https://jinyan-miu.github.io/embodied-papers/README.html) · [8 条路线与 48 篇导读](https://jinyan-miu.github.io/embodied-papers/guide.html) · [会议来源与筛选口径](https://jinyan-miu.github.io/embodied-papers/coverage.html)

从 14 个会议的公开目录中按题名筛出 **8,207 条候选题录**，含 5,608 条核心和 2,599 条支撑记录。题名筛选可能误收或遗漏。想从 RL Infra 过渡到机器人训练，可以先读第 3 条路线「VLA 强化学习与训练系统」，再看仿真与评测。

- 默认展示 48 篇推荐阅读。切到「全部题录」或直接输入关键词即可检索全库，也可用 `E0017` 这样的编号查找单篇论文。
- [VLA 与通用策略](https://jinyan-miu.github.io/embodied-papers/vla.csv) 有 715 条记录。[跨库索引](https://jinyan-miu.github.io/embodied-papers/rl-overlap.csv) 列出与强化学习库重合的 223 条题录，保留两套编号。
- 下载 [CSV](https://jinyan-miu.github.io/embodied-papers/papers.csv)、[BibTeX](https://jinyan-miu.github.io/embodied-papers/papers.bib)、[JSON](https://jinyan-miu.github.io/embodied-papers/papers.json) 或 [完整离线资料包](https://jinyan-miu.github.io/embodied-papers/Embodied-Papers-2025-2026.zip)。

[论文笔记](https://jinyan-miu.github.io/papers.html) 收录单篇阅读笔记，也可以从这里进入两个论文库。

## 写笔记与发布

网站使用 VitePress 构建，由 GitHub Actions 将 `main` 分支发布到 GitHub Pages。

1. **本地预览**　Windows 下双击 `start.cmd`，保持命令窗口开启。首次运行会安装项目依赖。
2. **新建或修改**　双击 `new-note.cmd`，脚本会按当天日期在 [docs/notes/](docs/notes/) 创建 Markdown 文件。也可以直接修改已有笔记，保存后查看预览。
3. **确认发布**　双击 `publish.cmd`。脚本会先同步远端、检查构建，再列出文件改动和待推送的提交。核对无误后输入 `Y` 并回车，其他输入会取消发布并保留本地修改。
4. **查看结果**　在 [Publish notes 部署记录](https://github.com/jinyan-miu/jinyan-miu.github.io/actions/workflows/pages.yml) 确认最新一次运行成功，再打开网站检查。分享浏览器里的线上文章链接即可。

> 仓库、提交历史和网站均公开。发布前检查正文、图片、附件、压缩包内部路径和文件元数据。请将私人资料、密钥和草稿留在仓库外。未来日期不会隐藏文章。

<details>
<summary>文章模板、图片与公式</summary>

复制 [template.md](template.md) 到 `docs/notes/`，建议用短英文文件名。文件开头的字段示例如下。

```yaml
---
title: "PPO 的裁剪方向"
summary: "用正负优势各举一个例子，比较裁剪前后的目标值。"
type: knowledge
topic: 强化学习
date: 2026-12-27
cover: valley
---
```

- `type` 可选 `blog`（博客）、`knowledge`（知识库）或 `papers`（论文笔记）。`topic` 可填写新主题。
- `cover` 可用 `terminal`、`valley`、`midnight`、`dusk`、`alpine`，也可用 [封面目录](docs/public/art/) 中其他 PNG 的文件名，省略扩展名。
- 正文用二级标题生成目录，用 `$r=1.2$` 写行内公式。图片放在 `docs/public/images/`，文中引用 `![图片说明](/images/example.png)`。

</details>

<details>
<summary>换电脑开发、只做本地检查</summary>

新电脑上先安装 Node.js 24 与 Git，再运行以下命令克隆仓库并启动本地预览。

```bash
git clone https://github.com/jinyan-miu/jinyan-miu.github.io.git
cd jinyan-miu.github.io
npm ci
npm run dev
```

用 `npm run build` 检查构建。也可以运行 `node scripts/publish.mjs --check`，同时检查笔记模板并列出待发布改动，不会上传。

如果在 GitHub 网页上直接提交到 `main`，也会触发部署。回到本地、工作区干净时先运行 `git pull --ff-only`。若无法快进合并，先备份本地修改并核对差异。

</details>

## 内容维护位置

| 修改内容 | 对应文件 |
| --- | --- |
| 署名、站名与简介 | [docs/profile.js](docs/profile.js) |
| 页面布局、样式与像素插画 | [Layout.vue](docs/.vitepress/theme/Layout.vue)、[style.css](docs/.vitepress/theme/style.css)、[art.mjs](scripts/art.mjs)。运行 `npm run art` 会覆盖同名插画 |
| 博客、知识库和论文笔记 | [docs/notes/](docs/notes/) |
| 两套手册的正文与学习路线 | [docs/rl-infra/](docs/rl-infra/) 和 [docs/megatron/](docs/megatron/)，各自的 `index.md` 保存学习路线 |
| 章节分组、索引与页面 | [collection.js](docs/.vitepress/theme/collection.js)、[entries.data.js](docs/.vitepress/theme/entries.data.js)、[Guide.vue](docs/.vitepress/theme/Guide.vue) |
| 交互实验与项目 | [GuideLab.vue](docs/.vitepress/theme/GuideLab.vue)、[MegaLab.vue](docs/.vitepress/theme/MegaLab.vue)、[Projects.vue](docs/.vitepress/theme/Projects.vue) |
| 手册离线阅读页与下载文件 | [docs/public/rl-kit/](docs/public/rl-kit/) 和 [docs/public/megatron-kit/](docs/public/megatron-kit/) |
| 论文检索页、题录、导读与下载文件 | [强化学习](docs/public/rl-papers/) 和 [具身智能](docs/public/embodied-papers/)，两者共用前者的 `reading-theme.css` 和 `reading-theme.js` |
| 发布脚本与自动部署 | [scripts/publish.mjs](scripts/publish.mjs) 和 [pages.yml](.github/workflows/pages.yml) |

**更新资料时请同步检查下载版。** 修改手册正文后，PDF、离线阅读页和 ZIP 需要单独更新。两个论文检索页都内嵌了题录数据，更新各自的 `papers.json` 时要同步更新检索页、Excel 或 CSV、BibTeX、资料包及相关统计。
