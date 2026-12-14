<div align="center">
  <img src="assets/hero.png" alt="轮转里程碑树面板 —— 里程碑、能力闭环与执行验证反馈" width="100%">
</div>

<h1 align="center">轮转里程碑树面板</h1>

<p align="center">
  <b>一个项目一棵能真正关掉的里程碑树。</b><br>
  DSH 插件：把 <code>项目愿景 → 里程碑 → 能力闭环 → 执行验证反馈</code> 放在同一屏，
  每个节点带结构化 prompt，能从节点直接起 DSH 会话，并显示项目服务的实时状态。
</p>

<p align="center">
  <a href="README.md">English</a> ·
  <a href="README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <a href="#安装">安装</a> ·
  <a href="#用法">用法</a> ·
  <a href="#数据模型">数据模型</a> ·
  <a href="#http-接口">HTTP 接口</a> ·
  <a href="#配置">配置</a> ·
  <a href="#安全边界">安全边界</a> ·
  <a href="#文档">文档</a> ·
  <a href="INSTALL.md">排障</a>
</p>

<p align="center">
  <a href="package.json"><img src="https://img.shields.io/github/package-json/v/Roshenn/dsh-looptree-dashboard?label=version" alt="version"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/Roshenn/dsh-looptree-dashboard" alt="MIT license"></a>
  <a href="https://github.com/Roshenn/dsh-looptree-dashboard/stargazers"><img src="https://img.shields.io/github/stars/Roshenn/dsh-looptree-dashboard" alt="stars"></a>
  <img src="https://img.shields.io/badge/node-%E2%89%A520-green" alt="node >= 20">
  <img src="https://img.shields.io/badge/dsh-%E2%89%A50.2.1--rc.3-blueviolet" alt="dsh >= 0.2.1-rc.3">
</p>

## 为什么

会话一结束，「为什么做这件事」就跟着蒸发：计划变成一串没人能追溯回愿景的 commit，
下一轮会话只能靠猜「当时说的『完成』指什么」。

这个插件把那份意图留在磁盘上、跟着代码走。每个项目先写一条**项目愿景**，再带一个 `rotation/v1`
卡片文件：里程碑（里程碑愿景 + 核心指标 + 主要能力闭环），把主要能力闭环落成可执行的**能力闭环**
（每条自带核心指标与实现思路），能力闭环开计划、执行，执行记录落回卡片。
面板是视图，DSH 是引擎。

## 特性

- **一个项目一条泳道**：里程碑 / 能力闭环 / 执行验证反馈三列一眼看完。已关闭的能力闭环折成
  `▸ 已闭环 N` chip 不占版面；显示风格里的「隐藏已闭环」可以连折叠行一起收掉，
  数量上提到卡片 chips。执行记录永不折叠，刚跑完的会话始终可见。
- **先愿景，后主要能力闭环**：里程碑第一个字段是 3–6 句愿景（≤ 1000 字），
  写「这个项目要变成什么样」，而不是功能清单；然后是 3–5 条**主要能力闭环**：
  要什么才能让这个愿景成立，按重要性排序、从第一性原理写。里程碑「确认达成」的闸门是
  **至少 1 个能力闭环 + 子项全部闭环**——不拿「主要能力闭环是否写完」当关闭条件。
- **核心指标只在能力闭环上**：每条能力闭环自己的 `metric` 衡量**这条支撑撑没撑住里程碑**
  （到什么程度算撑住）；里程碑层不再有指标，是否达成由「能力闭环全部闭环」表达。
  项目愿景在上：`project.vision`（≤ 1000 字）写整个项目最终要变成什么样，
  在项目名右侧的 **⋯ → 项目信息** 里改。
- **候选池带论证与落点，按重要性排**：里程碑按「主要能力闭环」生成候选，每条带
  承接条目 / 必要性 / 与闭环的关系 / **缺失影响** / **功能模块（改造现有还是新增）** /
  **协同面** / 证据 / 重要性（1–5），落盘按重要性降序；候选行悬浮出详情卡，行内带模块徽标。
  采纳后只读项不可改，核心指标与实现思路留空，用「生成 2 项」补。
- **不用来回切视图**：会话完成后面板 2s 内就地刷新，变了的节点打「新」角标，**保留到你点开**；
  空闲时比对卡片 mtime，另一个窗口或另一台机器的改动也会自动同步（不打角标）。
- **崩溃可恢复**：DSH 崩溃或强制重启后，卡片不会再卡在 `session … already exists`——
  已落盘的会话先 `resume` 重接，接不上就换新会话继续（新 id 回写卡片）；本机遗留的「运行中」
  记录在启动对账时判失败并关闭，卡上给「重跑（原地复用记录）/ 放弃（写原因关闭）」两个出口；
  失败记录不会自动放行收口。
- **从能力闭环开计划 / 执行 / 反馈**：先补核心指标与实现思路，才能「生成计划」（`409 FILL_REQUIRED`）；
  有计划之后才能「执行计划」（`409 PLAN_MISSING`）。计划走 `/plan`，执行在**同一会话**先 `/plan off`
  再 `/goal <objective>`；记录完成后自动追问一次复盘，把经验写回里程碑。
- **prompt 先看结构再发**：唯一实现 `lib/prompt.mjs`，所有 prompt 都由四块拼成——
  背景 / 当前节点 / 任务 / 输出，发送前先展开结构视图。覆盖优先级：节点级 > 卡片级 > 内置。
- **服务就在同一条泳道里**：每个项目列出自己依赖的服务，每 5s 探活，一键拉起时按当前平台
  （`mac` / `windows` / `linux`）挑对应命令。服务还能带一条 `build` 命令，点「一键编译」跑一次，
  跑完回退出码与输出尾巴。AI 可以读项目自动收集服务（含项目根与子目录的 `Makefile`，
  `make build` 就落成 `build`）——结果是草稿，探活、改完、确认后才写回。
  侧栏里的服务行可以拖拽排序：排在第一位的那个，就是会话卡片「打开服务」的默认对象。
- **跨项目一键拉起 / 一键关闭**：工具栏上有两个批量按钮。**拉起全部**先做端口冲突预检——
  两个服务配了同一端口就整批拒绝、一个都不拉，并把冲突列清楚（fail closed）；已在线的服务跳过。
  **关闭全部**按端口结束监听进程（包括你在终端里手动起的），单端口失败只记录、不打断整批。
- **会话里的两颗按钮**：模型选择器左边多一张小卡片。**服务**一键拉起当前工作区对应项目的全部
  离线服务（端口冲突仍然整批拒绝）；已经有服务在跑时按钮变成**打开服务**，在右侧内嵌浏览器里
  给每个在线服务各开一个 tab（不弹系统浏览器）。服务按钮右侧还有一个**小三角**，它是**服务选择器**：
  选中哪个，主按钮就只打开哪个（默认第一条，选中项在菜单里打勾）。菜单顶部有**拉起全部服务**
  （只拉起没在线的那些，全在线时置灰，不用再进面板补拉），下面还有**关闭并重新打开服务**与
  **关闭所有服务**（点两次确认），作用范围都只是当前项目。选中的服务没在线时，主按钮会回落到
  「把本项目全部拉起」。拉起 / 重启完成后会自动打开默认服务（顺序第一位；手动选过、且顺序没变时
  是选中的那个）——第一位打不开（watch、没地址、15s 内没监听）就不打开，不顺延到别的服务。**闭环**把主区切到该项目的聚焦视图并滚到当前节点
  （运行中 → 可开工 → 里程碑），面板里对应多一个「← 回会话」。工作区还没登记成项目时整张卡片不渲染。
- **条目字段就是可编辑的列表**：主要能力闭环 / 核心指标这类字段的编辑器可以一条一条
  添加与删除（`＋ 添加一条` / `×`），保存时自动重编号。没有拖拽排序：你敲进去的顺序就是写回的顺序。
- **指标可复算**：收敛健康度、关闭跨度、关闭速率、在途时长、超期数、ETA 全部由树算出，
  不靠手填。公式见 [rotation-card-spec.md](rotation-card-spec.md)。
- **空闲分支高亮**：按并行规范（上游在跑时，下游起不了会话）反推「现在能接活」的分支——
  卡片带「可开工」标签与青绿侧条，泳道头写「运行中 N · 可开工 N」，页脚「空闲分支 →」
  点一下展开并滚到那条分支。只有一条分支且在跑时完全不亮；只有一条分支且空闲时只做弱强调。
  子节点在跑时父节点不算空闲（不会出现「里程碑可开工、三个能力闭环都在跑」这种自相矛盾）。
  单条 / 多条按项目内部数，不新增任何字段。

## 看效果

| 泳道矩阵 | 节点详情 |
|---|---|
| ![泳道矩阵](assets/hero.png) | ![节点详情卡](assets/detail.png) |
| 每个项目一条泳道：里程碑 → 能力闭环 → 执行验证反馈。 | 点任意节点看字段、反馈、计划、执行记录与 prompt。 |

| 发送前的 prompt 结构 |
|---|
| ![prompt 结构](assets/prompt-structure.png) |
| 每条 prompt 发出前都能看到它的四块结构（背景 / 当前节点 / 任务 / 输出）。 |

<details>
<summary>整张矩阵 —— 6 个样例项目全在内</summary>

![整张泳道矩阵](assets/hero-full.png)

</details>

<sub>截图是 v0.22 的真面板（三列矩阵 + 右侧概览栏），数据是 `samples/` 里的样例卡。</sub>

## 安装

需要 **DSH `>=0.2.1-rc.3 <0.4.0-0`**（`engines.dsh` 声明）、**Node ≥ 20**。插件没有构建步骤——
`web/` 直接从磁盘读。

### A. 插件页 / 市场安装（常规）

本包已发布到 npm，最简单的 spec 是 `latest` dist-tag——永远指向最新版本：

```text
dsh-looptree-dashboard@latest
```

桌面端打开 **Plugins → Add plugin** 粘贴；命令行 profile 用：

```sh
dsh plugin --profile <profile> add dsh-looptree-dashboard@latest
```

想从 GitHub 装也可以，用浮动 tag spec——pnpm 会解析到最高的 release tag，发新版本不用改这行：

```text
github:Roshenn/dsh-looptree-dashboard#semver:*
```

```sh
dsh plugin --profile <profile> add "github:Roshenn/dsh-looptree-dashboard#semver:*"
```

重启 DSH，host 半才会挂载。**更新**：registry spec 会出现应用内 **Update** 按钮（Plugin Manager
去 npm 查新版本）；浮动 GitHub spec 每次重装都解析到最新 tag。

### B. 本地检出安装（只用于开发）

把检出登记成 profile 的 link 依赖，用 **DSH 自带的那份 pnpm** 安装：

```json
// ~/.dsh/profiles/<profile>/package.json
{
  "dependencies": { "dsh-looptree-dashboard": "link:<检出的绝对路径>" }
}
```

然后重启 DSH。profile 指向工作树，所以 `web/` 改动刷新页面即生效，`lib/` 改动要重启。
link 安装不会从 Git 或 registry 更新。

完整步骤、profile 陷阱与回滚见 [INSTALL.md](INSTALL.md)。

### 验证

```bash
curl -s http://127.0.0.1:<dsh端口>/rotation/api/health
# {"ok":true,"name":"dsh-looptree-dashboard","version":"0.13.3","base":"/rotation",...}
```

然后打开 `http://127.0.0.1:<dsh端口>/rotation/app/`，或点左栏的 **轮转里程碑树**。
`health` 404 说明 host 半没挂上，见 [INSTALL.md](INSTALL.md)。

## 用法

每天三步：

1. **看泳道**：里程碑展开成能力闭环，能力闭环的记录显示运行中 / 完成 / 失败与结果；
   待确认达成的里程碑是黄的，执行记录永不折叠。
2. **关掉该关的**：能力闭环的执行记录全闭环后自动收口；里程碑进入 **待确认达成**，人点「确认达成」
   才写 `closed_at`，确认后快照进里程碑历史，项目留在主泳道。闸门是
   **至少 1 个能力闭环 + 子项全部闭环**；从没拆出过能力闭环的里程碑，按钮是灰的。
3. **推下一步**：能力闭环先补**核心指标 + 实现思路**（或点「生成 2 项」），再「生成计划」；
   计划写回卡片后才能「执行计划」。每个节点都有 prompt 模板，**发起**先预览 prompt，
   再在项目的 `workspace` 里起真实会话。

每次编辑都写回磁盘，工具栏显示 `已写入 <文件> · <时间>`。

## 数据模型

```
~/.dsh/rotation/registry.json          项目注册表：[{ id, name, workspace, file }]
~/.dsh/rotation/candidates/            候选池：<卡片文件>__<节点 id>.json（运行时数据，不进项目 git）
<workspace>/.dsh/rotation.json         卡片真身（rotation/v1，跟着项目走）

project（卡片里的 `project` 块）
└── vision            ≤ 1000 字：这个项目最终要变成什么样

milestone（一张卡一个）
├── vision            3–6 句，≤ 1000 字
├── capabilities[]        3–5 条主要能力闭环：要什么才能让愿景成立（按重要性排序）
├── children[]        能力闭环（kind: capability，深度 2）
│   ├── capability       承接的主要能力闭环条目原文（只读，≤80 字）
│   ├── necessity     必要性：为什么它能帮里程碑达成（只读，≤200 字）
│   ├── causal        因果：做了它 → 里程碑哪一步成立（只读，≤200 字）
│   ├── metric        核心指标：到什么程度算撑住里程碑（≤300 字）
│   ├── approach      实现思路：核心思路（≤300 字）
│   ├── plan          计划书：生成计划后写入
│   ├── attachments[] 参考图：设计稿 / 目标 UI / 现状截图（≤12 张，文件存项目里的 .dsh/rotation-assets/）
│   └── children[]    执行记录（kind: exec，深度 3+）：一次会话一条
│       └── attachments[] 证据图：完成 / 失败截图（关闭时生成「附图 N 张」）
└── closed_milestones[]    ≤ 10 条快照，点「确认达成」时写入
```

候选池每行可悬浮出详情卡（承接能力闭环 / 必要性 / 因果 / 证据 / 重要性），
采纳后只把只读三件套写进卡片，核心指标与实现思路用「生成 2 项」补。

注册表在多台机器间共用（`~/.dsh` 走 git 同步），但 `workspace` 是各机器自己的绝对路径。
本机不存在的 workspace 条目当作「另一台机器的登记」：不显示、不占 id，写回时原样保留。

字段、不变量与面板映射见 [rotation-card-spec.md](rotation-card-spec.md)。

## HTTP 接口

host 半与 client 半都挂在 `/rotation` 下（可用 `basePath` 改）。全部返回 JSON；
写接口先校验、不过返回 `422`，通过后原子写（`tmp` + rename，不留 `.bak`——历史交给 git）。

| 方法 | 路径 | 作用 |
|---|---|---|
| `GET` | `/rotation/api/health` | 版本 + 解析出的路径 |
| `GET` `POST` | `/rotation/api/projects` | 列出 / 注册项目（`{name, workspace, provider?, model?}`） |
| `DELETE` | `/rotation/api/projects/<id>` | 取消登记（保留项目里的卡片文件） |
| `GET` `PUT` | `/rotation/api/cards` · `/rotation/api/cards/<id>` | 读 / 校验后写卡片 |
| `POST` `GET` | `/rotation/api/assets` | 上传附件（dataUrl → 内容寻址落盘）/ 读附件（只认 sha） |
| `GET` | `/rotation/api/prompts?file=&nodeId=` | 合成 prompt + 摘要 + lint 警告 |
| `POST` | `/rotation/api/action/plan` · `exec` · `reflect` | 在 DSH 会话里跑节点动作 |
| `POST` `GET` | `/rotation/api/run` · `/rotation/api/run/cancel` · `/rotation/api/runs` · `/rotation/api/run-config` | 节点会话与并发上限 |
| `GET` `PUT` | `/rotation/api/services` | 读 / 写卡片的服务配置 |
| `POST` | `/rotation/api/service/start` · `/rotation/api/service/stop` | 一键拉起 / 停止 |
| `POST` | `/rotation/api/service/build` | 一键编译：等退出后回退出码与输出尾巴 |
| `POST` | `/rotation/api/services/probe` · `/rotation/api/services/collect` | 服务探活 / AI 收集（草稿 → 预览 → 写回） |
| `GET` | `/rotation/api/services/collect?file=` | 某张卡的待确认服务草稿 |
| `DELETE` | `/rotation/api/services/collect?file=` | 删草稿：带 `&id=` 只删这一条，不带 `id` 整份作废（「移除所有」走这条） |
| `GET` | `/rotation/api/services/all` | 全部项目的服务、端口与冲突（`?probe=0` 不探活） |
| `POST` | `/rotation/api/services/start-all` | 拉起全部离线服务；`409` + conflicts 表示一个都没拉 |
| `GET` | `/rotation/api/session/context?sessionId=` | 会话 → 工作区 → 项目（含服务概览），给 composer 卡片用 |
| `POST` | `/rotation/api/services/stop-all` | 按端口结束本机监听进程；远程地址记进 skipped |

面板还会调几个只在界面里用的接口（`/rotation/api/sessions`、`/session`、`/workspaces`、
`/pick-directory`、`/candidates/*`、`/fill`、`/splits`），这些不算稳定契约——要基于它们开发请读
`lib/index.js`。

## 配置

**插件选项**（`cordis.patch.yml` / profile 的 patch 层）：

| 选项 | 默认 | 含义 |
|---|---|---|
| `basePath` | `/rotation` | 路由前缀；和别的插件抢 `/rotation` 时改这里 |
| `provider` / `model` | 跟随 GUI | 把节点会话钉到指定 provider 路由，不用 GUI 默认值 |

**环境变量**：`ROTATION_MAX_CONCURRENT`（默认 `3`），限制节点会话的并发；服务收集不设上限，也不占这个名额。

**服务**写在卡片里，每个命令字段既可以是字符串，也可以是平台映射：

```json
"services": [
  { "id": "panel", "name": "面板 4173", "url": "http://127.0.0.1:4173", "health": "/api/run-config",
    "start": { "mac": "node serve.mjs", "windows": "node serve.mjs" } },
  { "id": "preview", "name": "预览 5800", "url": "http://127.0.0.1:5800",
    "start": { "mac": "python3 -m http.server 5800", "windows": "python -m http.server 5800" },
    "cwd": "/tmp/rt-workspace" }
]
```

平台键：`mac`（也认 `darwin` / `macos`）、`windows`（也认 `win32` / `win`）、`linux`、`default`。
当前平台没有对应命令时，「一键拉起」不出现，服务块会说明原因。

**prompt 覆盖**写在卡片里：卡根 `prompts.<类型>`，或节点上的 `prompts[]`；
优先级 节点 → 卡片 → 内置，详情卡会标注来源。

## 安全边界

除了 DSH 本来就要发出的模型调用，数据不出本机。

- 面板由 DSH 自己的 web server 托管，只监听回环地址。
- **写接口要令牌，读接口不设防**：`POST` / `PUT` / `DELETE` 由浏览器以 http(s) 来源发起时
  必须带 `x-rotation-token`。令牌每个进程随机生成，只注入插件自己托管的那份面板 HTML——
  跨源页面受同源策略限制读不到它，所以本机任意网页都不能再跨源调 `stop-all`（按端口杀进程）、
  `probe`、`run`。非浏览器客户端（命令行 / 脚本，不带 `Origin`）与 `dsh-app://` 外壳放行，
  它们本来就能直接跑 shell；要把令牌固定成已知值给脚本用，设 `ROTATION_TOKEN`。
  读接口（`GET`）仍然开放——**DSH 运行时本机任意页面都能读卡片内容**，装了本插件就别把 DSH 绑到公网接口。
  `npm run mock:auth` 是这条口径的回归测试。
- **「一键拉起」执行的是卡片里的 shell 命令**：别人写的 `rotation.json` 当作可执行代码看待。
  面板在 spawn 前一定先显示平台、命令与 `cwd`，进程独立成组，可以停。
- 节点会话走进程内 `ctx.agents`，沿用 GUI 的凭据与 provider 路由——插件自己不存任何 key。
- 数据只落两处：项目的 `.dsh/rotation.json` 与 `~/.dsh/rotation/`。卸载插件不会删这两处。

## 已知限制

- 面板没有会话列表与对话历史；执行记录只带会话 id，不带 transcript。
- 只监听回环、读接口不鉴权，这是设计取舍（见上）；写接口要令牌。
- UI 文案目前只有中文；数据模型与接口是中性的。
- prompt 里的 Markdown 是纯文本，这是故意的——DSH 聊天气泡不渲染 markdown。
- 图片存在 `<workspace>/.dsh/rotation-assets/`，是否进项目 git 由该项目的 `.gitignore` 决定；
  导出的 JSON 不含图片字节，换机器要连这个目录一起拷。删图只删卡片引用，
  `npm run assets:gc`（默认 dry-run）清理未引用的文件。
- 附件只收 png / jpeg / webp，单张 ≤ 8MB、每个节点 ≤ 12 张；纯文本模型只能读到文件名与
  `alt` 说明，看不到像素——多模态模型才会真正看图。
- 候选池是运行时数据，存在 `~/.dsh/rotation/candidates/`，不随项目 git 同步：换机器候选带不过去，
  采纳后写进卡片的能力闭环才会跟项目走。
- 「关闭全部」按端口找监听进程：Windows 先走 `Get-NetTCPConnection`，再回退 `netstat` + `taskkill`；
  macOS 依赖系统自带的 `lsof`；Linux 回退 `ss` / `netstat`。URL 不是本机回环地址
  （`localhost`、`127.0.0.0/8`、`::1`）的服务记进 skipped、绝不按端口杀——配置里写
  `https://example.com` 不该把本机 `:443` 上的进程带走。

## 开发

```bash
npm run dev            # 假宿主，不装 DSH 也能看 → http://127.0.0.1:4180/rotation/app/
npm run preflight      # lint:plugin → client 契约 → 会话状态机 → 样例 → 打包自检
npm run check          # 对着正在跑的 DSH 验 health / panel / registry
```

单独跑：`npm run lint:plugin`、`mock:client`、`mock:session`、`mock:action`、`mock:prompt`、
`mock:candidates`、`mock:genbtn`、`mock:closure`、`mock:registry`、`mock:services`、`mock:services-batch`、
`mock:stale-run`、`validate:samples`。旧卡迁移：`npm run migrate:capabilities`——把目标 / 构思折叠成能力闭环、
阻碍项改名主要能力闭环；默认干跑，`--write` 写盘并生成 `<卡片>.capabilities-backup.json`。
更早的卡（0.13 之前）先跑 `migrate`、`migrate:single-idea`、`migrate:blockers`、`migrate:milestone`，
同样默认干跑。

架构、事件流与目录说明见 [docs/architecture.md](docs/architecture.md)。

## 文档

| 文档 | 什么时候读 |
|---|---|
| [INSTALL.md](INSTALL.md) | 安装、更新、验证、回滚、排障 |
| [rotation-card-spec.md](rotation-card-spec.md) | 手写或迁移 `rotation/v1` 卡片 |
| [docs/architecture.md](docs/architecture.md) | 改 host / client 两半或会话执行器 |
| [docs/prompts.md](docs/prompts.md) | 改 prompt 结构、覆盖规则或 lint |
| [docs/execution-records.md](docs/execution-records.md) | 读计划 / 执行 / 反馈记录格式 |
| [docs/dev-setup.md](docs/dev-setup.md) | 配一台机器来开发这个插件 |
| [CHANGELOG.md](CHANGELOG.md) | 查版本之间改了什么 |
| [docs/devlog.md](docs/devlog.md) | 当前设计背后的历史记录 |
| [docs/backlog.md](docs/backlog.md) | 已盘点但还没做的提升点（按闭环分组，标了「必须现在 / 可延后」） |

## 贡献

这是个人工具，只是恰好公开。欢迎提 issue 报 bug——附上 `/rotation/api/health` 的输出与控制台报错。
比修 bug 更大的改动请先开 issue，避免数据模型分叉；不想等就直接 fork，MIT 允许。

## 许可证

[MIT](LICENSE) © 2026 jrri
