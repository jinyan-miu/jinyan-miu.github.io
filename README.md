# Jinyan's Notes

[访问网站](https://jinyan-miu.github.io/) · [查看部署进度](https://github.com/jinyan-miu/jinyan-miu.github.io/actions)

用 VitePress 整理强化学习、AI Infra 和分布式训练笔记。项目页包括 PPO 裁剪实验室和 KV Cache 显存估算器。初始 9 篇文章和日期为示例，技术笔记内附有论文链接。

## 如何更新

1. 用 VS Code 打开整个项目。双击 `start.cmd` 可预览，保持命令窗口开启。
2. 双击 `new-note.cmd` 创建当天的笔记，也可以直接修改 `docs/notes` 里的 Markdown。保存后检查本地预览。
3. 双击 `publish.cmd`。脚本会同步远端、检查构建并列出将要公开的文件。确认后输入 `Y` 并回车。
4. 在顶部的部署进度链接中查看 Publish notes 的最新记录。出现绿色对勾后刷新网站。关闭本地预览不影响线上访问。

如果用 GitHub 网页编辑文章，提交到 main 分支同样会触发部署。回到本地后先同步再改相同文件。若快进合并失败，先备份自己的改动并检查差异，脚本不会强制覆盖。

## 文章格式

将 `template.md` 复制到 `docs/notes/`，用简短的英文文件名。两行 `---` 之间填写以下字段。

| 字段 | 用途 |
| --- | --- |
| title | 文章标题 |
| summary | 列表里的一句摘要 |
| type | blog（博客）、knowledge（知识库）或 papers（论文笔记） |
| topic | 主题名，可直接增加新主题 |
| date | 形如 2026-12-27 的日期 |
| cover | terminal、valley、midnight、dusk、alpine，或 docs/public/art 下自备 PNG 的文件名，省略扩展名 |

正文从第二行分隔符之后开始。用二级标题生成目录，用 `$r=1.2$` 写行内公式。图片放到 `docs/public/images/`，在文章里引用 `![说明](/images/example.png)`。

所有源码和提交历史均公开。请把私人资料、密码和未完成的草稿放在项目以外。未来日期不会隐藏文章。

## 主要文件

- `docs/profile.js` 控制署名、站名、简介和关于页。
- `docs/.vitepress/theme/` 里的 Layout.vue、Projects.vue 和 style.css 控制网站布局、互动项目和样式。
- `scripts/art.mjs` 生成像素插画，运行 `npm run art` 会覆盖对应文件。
- `.github/workflows/pages.yml` 负责在 main 分支收到提交后自动构建和发布。

## RL Infra 学习手册

[在线目录](https://jinyan-miu.github.io/rl-infra/) 收录 23 篇文章。[第 20 篇](https://jinyan-miu.github.io/rl-infra/20-labs.html) 可直接操作四个实验。

- 网站正文放在 `docs/rl-infra/`，第 01 至 23 篇按文件名和 `chapter` 字段排序，学习路线在 `index.md`。
- 分组和目录在 `docs/.vitepress/theme/collection.js`、`Guide.vue`。实验界面在 `GuideLab.vue`，计算逻辑在 `docs/rl-infra/lab-core.js`。
- `docs/public/rl-kit/` 里的 PDF、离线阅读页、实验脚本和 ZIP 是原手册的发布快照。修改网页正文后，这些下载文件需要单独更新。

在另一台电脑开发时，安装 Node.js 24 与 Git，克隆仓库，运行 `npm ci` 和 `npm run dev`。完整检查用 `npm run build`。发布脚本只面向该个人站的 main 分支。
