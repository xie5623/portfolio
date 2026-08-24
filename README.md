# 解宇航 · 作品集

个人作品集静态网站：卡片式首页展示 3 个真实项目（科研 / 机械设计 / 嵌入式三个方向），点击卡片进入每个项目的独立详情页。

- 线上地址：https://xie5623.github.io/portfolio/
- 技术栈：纯 HTML / CSS / JS，无框架、无构建步骤、无外部 CDN 依赖
- 内容由 `data/projects.json` 单一数据源驱动渲染，全部为相对路径，可在 GitHub Pages 子路径下正常工作

## 项目一览

| 项目 | 类别 | 状态 |
| --- | --- | --- |
| 壳聚糖基 ROS 响应性递药水凝胶的制备及其性能研究 | 科研 / 生物材料 | 已结项 · 成绩良好 |
| 蟋蟀 3D 金属拼装模型设计方案（电火花线切割工艺） | 机械设计 / 工艺设计 | 阶段 1 设计完成 · 待首件试切 |
| 竞赛抢答器设计（微控制器课程结业设计） | 嵌入式 / 单片机 | 已完成 · 仿真与实物验证 |

## 目录结构

本地工作目录：

```
portfolio-site/
├── site/                      # 网站内容（推送到 GitHub 后整体作为仓库根目录）
│   ├── index.html             # 首页：Hero + 项目卡片网格 + 关于我
│   ├── 404.html               # 404 页（部署后位于 /404.html）
│   ├── projects/              # 每个项目一个子目录，各自含 index.html
│   │   ├── ros-hydrogel/
│   │   ├── cricket-metal-model/
│   │   └── quiz-buzzer/
│   ├── data/projects.json     # ★ 唯一数据源：站点信息 + 3 个项目全部内容
│   └── assets/
│       ├── css/style.css      # 全站样式（响应式）
│       └── js/projects.js     # 数据驱动渲染：首页卡片 + 详情页内容
├── README.md                  # 本文档（部署时复制到仓库根）
├── .gitignore                 # 忽略 _source/ 等内部文件
├── docs/                      # 内部架构与内容说明（不随站点发布）
└── _source/                   # 项目原始素材与提取脚本（git 忽略，不发布）
```

部署到 GitHub 后，**仓库根目录 = 网站根目录**：

```
portfolio/                     # GitHub 仓库（xie5623/portfolio）
├── index.html                 # 首页，即 https://xie5623.github.io/portfolio/
├── 404.html
├── README.md
├── .gitignore
├── projects/
├── data/
└── assets/
```

## 本地预览

方式一（推荐，与线上行为一致）：

```bash
cd site
python -m http.server 8000
# 浏览器打开 http://localhost:8000/
```

方式二：直接双击 `site/index.html`。

> 注意：首页与详情页通过 `fetch` 读取 `data/projects.json` 渲染。部分浏览器（Chrome/Edge 等）禁止在 `file://` 协议下发起 fetch，双击打开时可能渲染不出内容；请优先使用方式一。

## 部署到 GitHub Pages（从零开始）

### 第 1 步：新建空仓库

1. 打开 https://github.com/new
2. Repository name 填 `portfolio`（在你的用户名 `xie5623` 下）
3. 可见性选择 **Public**
4. **不要**勾选 "Add a README file" / ".gitignore" / license（保持空仓库，避免初始提交冲突）
5. 点击 **Create repository**

### 第 2 步：把网站文件放到仓库根

本地 `site/` 目录就是网站内容，部署时它整体作为仓库根目录：

1. 把本文件 `README.md` 与 `.gitignore` 复制到与 `site/index.html` 同级的目录（即 `site/` 内），使「网站根目录 = 仓库根目录」。复制后 `site/` 内应同时包含 `index.html`、`404.html`、`README.md`、`.gitignore`、`projects/`、`data/`、`assets/`。
2. 进入 `site/` 目录打开终端，执行：

```bash
git init
git add .
git commit -m "初始提交：作品集网站"
git branch -M main
git remote add origin https://github.com/xie5623/portfolio.git
git push -u origin main
```

> 提示：`_source/` 与 `docs/` 属于内部工作文件，默认已被 `.gitignore` 排除，不会被推送。

### 第 3 步：开启 GitHub Pages

1. 打开仓库 https://github.com/xie5623/portfolio → **Settings** → 左侧 **Pages**
2. **Build and deployment** → **Source** 选择 **Deploy from a branch**
3. **Branch** 选择 `main`，目录选择 **/ (root)**，点击 **Save**
4. 等待 1～2 分钟，出现 "Your site is live at …" 即部署完成

### 第 4 步：访问

打开 https://xie5623.github.io/portfolio/

以后每次更新网站，只需：

```bash
git add .
git commit -m "更新：…"
git push
```

GitHub Pages 会自动重新部署（约 1 分钟生效）。

## 如何添加新项目

1. 编辑 `site/data/projects.json`，在 `projects` 数组末尾追加一个项目对象，字段与现有项目保持一致：`id / slug / title / subtitle / category / year / status / description / role / team / advisor / techStack / highlights / links / cover / fileDeliverables`。注意：
   - `slug` 必须唯一，只含小写英文、数字、连字符，它决定详情页的目录名与 URL
   - `description` 用**空行**分段，页面会自动拆分为多个段落渲染
   - `links` 中为 `null` 的字段不会渲染（不出现死链）
   - `cover` 是卡片封面占位色（如 `#3E7CB1`），未来可替换为真实封面图
2. 复制任意现有详情页 `projects/<任意slug>/index.html` 为 `projects/<新slug>/index.html`，只改两处：
   - `<body data-page="detail" data-slug="<新slug>">`
   - `<title><项目名> - 解宇航的作品集</title>`
   其余内容（标题、副标题、正文、角色、技术栈、成果要点、交付文件等）会由 `assets/js/projects.js` 从 `data/projects.json` 自动渲染，无需手写。
3. 本地预览确认首页出现新卡片、详情页内容完整后，`git add . && git commit -m "新增项目：…" && git push`。

## 说明

- **未使用 GitHub Actions**：本站采用 GitHub 官方手动部署方式（main 分支 + / (root)），步骤少、零维护，无需额外 workflow 文件；后续如需要自动构建发布流程，可再补充 `.github/workflows/deploy.yml`。
- 页面为数据驱动渲染（JS 读取站内 `data/projects.json`），不依赖任何外部网络资源，断网或无法访问外网 CDN 时样式与内容均正常。
