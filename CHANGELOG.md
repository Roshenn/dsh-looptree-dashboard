# CHANGELOG

## 未发布 — 已登记项目卡片缺失时：面板提示 + 「+ 项目」可重新找回

- **触发**（2026-12-20，用户反馈）：面板里找不到 `demand-collection`，打开「+ 项目」也看不到它。
- **定位**：`~/.dsh/rotation/registry.json` 和 DSH 的 `storages/workspace.json` 都有它；
  但项目目录里的 `.dsh/rotation.json` 不在了——`/api/cards` 回 `ENOENT` 条目，面板
  `.filter(x => x.card)` 把它静默丢掉；同时 `/api/workspaces` 只要注册表有路径就当已登记，
  于是「+ 项目」也不列它，形成无处可加的闭环死路。
- **根因（数据层）**：项目仓库 2026-12-08 的 `chore: 停止跟踪 .dsh/rotation.json` 提交
  实际用删除（`D`）而不是取消跟踪，随后 `pull --rebase` 把这个删除同步到本机：
  `demand-collection`（`2a690a9`）、`english-chunk`（`35f269b`）、
  `story-weft`（`7825748`）、`demo-animation-producer`（`b9218ee`）四张卡一起没了。
  本机已从各自父提交恢复四张卡（`demo-animation-producer` 的旧 workspace 路径同步为搬家后的路径）。
- **插件修法**：
  - `/api/workspaces` 只把「卡片还在」的登记视为已占用；已登记但卡片缺失的工作区
    继续出现在「+ 项目」里并标记 `stale: true`（排最前），响应补 `missingCount`。
    走 `addProject` 已有的 stale 接管分支即可重新登记并创建卡片。
  - 面板启动 / 自动刷新时把 `/api/cards` 的失败条目收进 `CARD_ERRORS`，用横幅明文提示
    「N 个项目读不到卡片」并指向 git 历史恢复；不再静默消失。
- **验证**：新增 `scripts/workspace-picker-mock.mjs`（真实 dev-host + 临时 DSH 工作区存储），
  覆盖「缺失卡片目录仍可选 → 重新添加 → 卡片接口恢复可读」；浏览器实测横幅、下拉
  `（已登记 · 卡片缺失）`、重新添加后横幅消失且泳道出现。`npm run preflight` 全绿。
  真机面板恢复后显示 6 个项目，`demand-collection` 在列且「当前闭环」定位正常。

## 0.22.3 — 品牌图标：选定的 B · Swimlane Loop

- **触发**（2026-12-14，用户选择）：在插件图标比选中，looptree 采用 **B · Swimlane Loop**——
  一根主干分出三条圆角泳道，中间的泳道收成带琥珀色种子的循环节点。
- **改法**：仓库根新增 `icon.svg`（36×36，选定稿逐字节复制，未改内容）；`package.json` 增加顶层
  `"icon": "./icon.svg"` 与 `"./icon": "./icon.svg"` 导出，`files` 加入 `icon.svg`，
  让安装包与插件页都能读到该图标。运行时代码与面板未改。
- **验证**（2026-12-14）：`npm run preflight` 全绿；`npm pack --dry-run --json` 的打包清单含
  `icon.svg`；`icon.svg` 与选定稿 SHA-256 一致（`465c594a…`）。

## 0.22.2 — 安装改为 npm `latest`，GitHub 路径浮动

- **原因**：包已发布到 npm；文档里写死 `#vX.Y.Z` 会让安装命令随版本过期，用户只能装到旧版。
- **改法**：README / README.zh-CN / INSTALL 的常规安装改为 `dsh-looptree-dashboard@latest`；
  GitHub 备选写成 `github:Roshenn/dsh-looptree-dashboard#semver:*`（pnpm 解析到最高 tag）。
- **更新段**：registry spec 支持应用内 **Update**；浮动 spec 每次重装取最新 tag。
- **开发段**：link 安装明确只用于一次性验证 profile，日常 profile 走 registry。
- **验证**：只改文档与版本号；`npm pack --dry-run` 内容不变。

## 0.22.1 — 安装方式改为 GitHub 仓库 tag 安装

- **触发**（2026-12-14，用户要求）：插件的正规安装方式应是不依赖本机仓库副本的远程安装；
  link 安装只保留给开发。
- **改法**：README / README.zh-CN 的安装段改为「插件页或 `dsh plugin add` + tag spec」为常规路径，
  link 降级为「本地检出（只用于开发）」；INSTALL.md 按常规安装 / 更新 / 开发安装 / 验证 / 排障 / 回滚重写。
- **顺带修掉**：`engines.dsh` 原先写在 `dsh.engines` 下，DSH 只读顶层 `engines.dsh`——
  等于从未声明过；现已挪到顶层并补 `<0.4.0-0` 上限。
- **验证**：只改文档与 manifest；`node --check lib/index.js` 通过，`engines.dsh` 用 semver
  （`includePrerelease: true`，与 DSH 一致）验证 0.3.0-rc.1 / 0.3.1-rc.1 通过、0.4.0 拒绝。

## 未发布 — DSH 0.3.0：面板接口被自身访问闸门 503 挡住，卡片→会话跳转全挂

- **触发**（2026-12-12，用户反馈）：升级 DSH 0.3.0 后，点节点卡片下缘「查看会话」跳不到对应会话；
  面板看起来正常，只是点了没反应（或回一句 `sessions.retain: unknown session session-aaaa1111-…`）。
- **定位**：在真机面板里打开连接诊断，探测记录写明
  `candidate /rotation/api → dsh-app://app/rotation/api → status 503`，
  body 为 `{"code":"access-check-unavailable","error":"宿主没有提供 connection 服务，接口无法校验调用者…"}`
  —— 是**本插件自己的闸门**在拒绝，不是宿主准入。
- **根因**：DSH 0.3.0 删掉了 `connection.requestRejection`（upgrade-guide v0.2.2-rc.2
  connection-page-peer：准入迁到 `webServer.register({ auth })` + `webserver/authorize`）。
  `gateApiAccess()` 拿不到这个方法就按「无法校验调用者」回 503，于是 `/rotation/api/*` 全体 503；
  面板 `resolveApiBase()` 探不到 API，回落到 `web/cards.js` 只读样例。样例卡片里的 session id 是
  演示占位（`session-aaaa1111-…`），宿主当然不认识 —— 表面上像「卡片与会话的联系断了」。
- **改法**：闸门按两代宿主分支 —— 有 `requestRejection` 走旧逻辑；没有则信任宿主路由准入
  （`peer` 由 handler 末尾参数给出），无 peer 且无写令牌才拒（401）。路由注册显式声明
  `auth:'required'`，老 webServer 不认该字段时回退旧写法。面板侧：嵌入态新增「未连接宿主」横幅 +
  连接诊断入口（此前 `#save-state/#data-src` 在嵌入态是隐藏的），非 http(s) 页面先试同源相对候选，
  探测失败记录响应体，只读样例行不再把占位 session id 发给宿主。
- **验证**：`npm run preflight` 全绿；`mock:auth` 25 项通过，新增 0.3.0 准入形态一轮
  （无 peer 读 → 401、有 peer 读 → 200、`/api/cards` 200、令牌通道 200、跨源写仍 403）。
- **注意**：host 半改动要重启 DSH 才生效；只刷面板只能拿到新的横幅与诊断。

## 未发布 — 桌面窗口顶栏让开窗口按钮：红绿灯与宿主控件不再压在品牌上

- **触发**（2026-11-27，用户截图圈出顶栏）：面板顶栏左上角被 macOS 红黄绿按钮压住，标题右侧
  还叠着两块画在页面之上的灰色小图形（形状是侧栏图标与「+」圆圈）。
- **定位**：标题左沿量到 `51.5`，正好等于嵌入模式的 `12 + 28 + 11`，而不是独立窗口的
  `20 + 28 + 11` —— 命中的是「侧栏收起、面板贴着窗口左上角」的主区 iframe，不是独立窗口。
  标题字形与干净渲染比对 IoU `0.86`、墨量比 `1.10`：**没有双渲染**，那两块灰图是宿主
  `shell.leading` 座上的「重开侧栏 / 新建会话」控件，画在面板之上。
- **根因**：面板没实现宿主的窗口 chrome 契约，而且两条放置路径各断一处：
  - 独立窗口：桌面 preload 用 `markDocumentPlatform()` 把 `process.platform` 写进
    `<html data-platform>`，面板里这个属性一次都没被读过（`-webkit-app-region` 同样是 0）。
  - 主区 iframe：窗口 chrome 的带宽挂在**宿主文档** `:root` 的
    `--dsh-frame-leading-clearance` 上，跨文档不继承，面板永远拿不到，只能沿用 12px 内边距。
  - 宿主侧事实：macOS hiddenInset 红绿灯占 `x 16..68 / y 18..30`；侧栏收起时 `shell.leading`
    座挂在框架左上角、覆盖所有主面板。
- **口径**：只在桌面窗口生效，web 直开保持原样。
  - 独立窗口：`html[data-platform="darwin"] .topbar` 的 `padding-left` 取
    `max(var(--dsh-frame-leading-clearance,0px),76px)`（76 = 红绿灯右沿 68 + 8 间隙）；
    同一条顶栏 `-webkit-app-region:drag`，条内 `button/input/a/select/textarea` 回 `no-drag`；
    `[data-fullscreen]` 回落到 20px。
  - 主区 iframe：`adoptHostWindowChrome()` 在**同源**前提下读宿主那棵树上的让位带 ——
    先读 iframe 元素自己的计算值（变量常挂在祖先元素而非 `:root`），再退到 `:root`；
    只在 iframe 贴窗口左上角（`left/top ≤ 2`）且宿主平台不是 win32 时镜像到本文档。
    宿主常在首帧之后才发布，按 `0/120/400/1200/3000ms` 重试，并监听 `resize` 与
    `visibilitychange`；让位带消失（侧栏展开、退出全屏）时撤回。
  - 同源兜底：桌面窗口里贴角、但宿主这一帧还没发布变量时，同样按 160px 兜底
    （`web GUI` 没有 `data-platform`，不会命中）。
  - 跨源兜底：外壳把面板放进另一个 origin 的 iframe 时变量读不到，用宿主 CSS 里的常量
    `160px`（`[data-platform=darwin] .frame[data-sidebar-collapsed]` 的让位带宽，全屏 84px；
    `shell.leading` 座两个 28px 控件占 x 88..144），并以「iframe 是否铺满窗口」判断面板是否
    贴着窗口左上角。web GUI 同源，走不到这条分支。
  - 踩过的两个坑：首批实现只读 `:root` 且不重试，真窗里不生效（变量其实挂在 frame 元素上、
    且首帧后才发布）。
  - 兜底：插件窗口没挂上 preload 时，`外壳协议 dsh-app: + 非嵌入 + macOS` 才补 `data-platform`。
- **顺带修掉的两个顶栏缺陷**：
  - `html[data-embed="1"] .brand-sub{display:none}` 是死选择器（元素是 `id="brand-sub"`），
    嵌入模式一直没收起版本行、白占约 200px → 改 `#brand-sub`。
  - 900–1200px 之间没有断点，顶栏文本可折行：935×564 实测副标题折两行把品牌块顶到
    `60.4px`（条高 56px），h1 顶部 `y=-2.7` 被窗口上沿切掉 → 顶栏关键文本 `white-space:nowrap`
    + `@media (max-width:1200px){.brand p{display:none}}`。
- **真窗复检**（2026-11-27 09:52，面板窗口重载后由页面探针回传）：
  `embed=1 proto=dsh-app: anc=dsh-app://app`、`frame=0,0`、`clrFrame=160px`、`clrRoot=-`、
  `pad=160px`、`iw/ow=2503/2503`——同源路径从 frame 元素上取到了 160px；同时证明变量确实
  不在 `:root`（第一版读 `:root` 读空，就是当初「刷新了还压着」的原因）。用户确认标题已让开。
- **落点**：`web/index.html`（顶栏 chrome 块、iframe 镜像逻辑、`#brand-sub`、1200px 断点、
  nowrap 规则）、`scripts/check-window-chrome.mjs`（静态守卫 27 条）、`package.json`
  （`check:chrome`）、`scripts/preflight.mjs`（接进自检）。
- **验证**：`npm run check:chrome` 27/27；Playwright 独立窗口 12 条（darwin 下
  `padding-left=76px`、h1 左沿 115、drag/no-drag、宿主变量 120px 生效、fullscreen 回 20px、
  935×564 品牌块 28px 且 h1 `top=15.9`、embed 副标题 none）；iframe 路径 6 条（贴角 + 让位带 152px → `padding-left=152px`、h1 左沿 191；
  变量挂在祖先元素、500ms 后才发布两种宿主行为也能补上；宿主没发布 / 非 darwin /
  面板没贴角三种情况都保持 12px）；`npm run preflight` 全绿。

## 未发布 — `/rotation/api/*` 过 DSH 自己的访问闸门：跨源页面读不到、也调不动

- **触发**（2026-11-25，fksylsy 在 awesome-dsh-plugin 收录 PR 上的评审意见，同一条也适用于本插件）：
  插件的 HTTP 路由没有走 DSH 的访问校验（`ctx.connection.requestRejection`），
  浏览器里任何一个开着的网页都能调它们。原来的口径是「读接口不设防、写接口要令牌」，
  而 `access-control-allow-origin: *` 让**读**变成真正可被跨源页面拿走的数据（项目路径、卡片正文、服务配置）。
- **口径**（本轮拍板）：两层，先栅栏后令牌。
  - 第一层：`/rotation/api/*` 先过宿主 `connection.requestRejection`——Host 校验挡 DNS rebinding，
    Origin 校验挡跨源页面，浏览器会话 cookie 挡「本机随便一个页面」。没有 `connection` 服务就 503，
    不裸奔。拒绝响应**不带 CORS 头**，跨源页面连原因都读不到。
  - 第二层：原有写令牌不动（http(s) 跨源写必须带 `x-rotation-token`），
    同时升级为「过栅栏的通行证」——CLI 与 `dsh-app://` 外壳拿不到 http 的 cookie，
    但它们能拿到注入的令牌，所以仍走这条路，行为不变。
  - 静态资源与面板 HTML 不设栅栏：它们不含数据，令牌靠同源策略保护（跨源读不到 body）。
- **落点**：`lib/index.js`（`inject` 加 `connection`；新增 `tokenMatches` / `readConnection` /
  `gateApiAccess` / `sendJsonBare`，闸门挂在 `rotationHandler` 的 api 分支上，CORS 预检仍先答）、
  `scripts/dev-host.mjs`（假宿主的 `connection` 替身，`MOCK_FENCE=strict` 复现真实三条语义）、
  `scripts/auth-mock.mjs`（新增严格栅栏一组断言）、`scripts/check-install.mjs`（带 `ROTATION_TOKEN`）、
  8 个 mock 与 `verify-package.mjs` 的假 ctx 补 `connection` 替身、`README.md`、`docs/backlog.md` 五-9。
- **边界**：只拦 `/rotation/api/*`；`/rotation/app/*` 与 `${base}/` 跳转保持公开（UI 与静态资源）。
  预检 `OPTIONS` 仍直接回 204——预检请求带不了自定义头，拦它等于把 `dsh-app://` 外壳的跨源写一起关掉。
- **验证**：`npm run mock:auth` 19 项全过（含 401 无会话 / 403 篡改 Origin / 403 跨站标记 /
  令牌放行 / cookie 放行 / 预检 204）；`npm run preflight` 全绿。

## 未发布 — 闭环卡片支持图片：能力闭环挂参考图、执行记录挂证据图

- **需求**（2026-11-15，用户）：闭环卡片里没法加图片，但开发闭环经常要贴产品截图、UI 修复前后对照；
  截图进不来，证据只能靠文字，UI 类任务尤其吃亏。
- **口径**（本轮拍板）：① 只挂 `capability` / `exec`——能力闭环放「改前 / 设计稿 / 目标 UI」参考图，
  执行记录放「改后 / 失败现场」证据图；里程碑只承载愿景，不加；`issues` 没有新增入口，先不挂。
  ② 图片存项目内 `<workspace>/.dsh/rotation-assets/`，按 sha256 内容寻址，卡片只存元数据
  （不写 base64、不写绝对路径）。③ 图片路径 + `alt` 说明进 prompt 背景；执行记录关闭时附图可生成
  「附图 N 张」证据行。
- **落点**：`lib/assets.mjs`（新增）、`lib/index.js`（`POST/GET /api/assets`）、`lib/core.mjs`
  （附件校验 + 上下文键）、`lib/prompt.mjs`（附件行 / goal 提示）、`web/index.html`（附件段、
  粘贴 / 拖入 / 选文件、灯箱、说明、移除、关闭证据行、卡片 chip、快照）、`serve.mjs`（样例服务器镜像）、
  `scripts/assets-mock.mjs`（10 条断言）、`scripts/gc-assets.mjs`（孤儿清理）、`scripts/preflight.mjs`、
  `package.json`、`rotation-card-spec.md` 与两份 README。
- **改法**：
  - 上传先落图再写卡：`POST /api/assets` 收 dataUrl → magic bytes / 大小校验 → sha256 → `tmp + rename`
    原子写；同 sha 直接复用。面板拿到 attachment 后追加到节点再 `PUT /api/cards`。
  - 卡片字段 `attachments[]`：`{ sha, path, name, mime, bytes, w, h, at, alt? }`，`path` 必须由
    `(sha, mime)` 推出；每节点 ≤12 张、单张 ≤8MB、只收 png / jpeg / webp。
  - 客户端压缩：长边 ≤1920、WebP q=0.92，超 2MB 退 1600 / 0.82；`createImageBitmap` + canvas 顺带清 EXIF。
  - prompt：`path: <绝对路径>（name：alt）`，路径行不折行、不参与 72 列 lint；`prompt_context.fields`
    自动补 `capability.attachments` / `node.attachments`；`/goal` 指针加「与 attachments 里的参考图」。
  - 关闭：`proof` 为空且有附件 → 「附图 N 张：…」；没有附件保持「（面板关闭，未附证据）」。
  - 删除只删引用；`npm run assets:gc`（默认 dry-run）清理未引用且 >24h 的文件；任一张卡读不出来就整体不删。
- **边界**：图片是否进项目 git 由项目 `.gitignore` 决定；导出 JSON 不含图片字节；文件缺失显示
  「附件缺失」占位；纯文本模型只能读到文件名与 `alt`；读接口不鉴权（与卡片读同口径，只监听回环）。
- **验证**：`npm run mock:assets` 10 条全过；`npm run preflight` 全绿；`node serve.mjs` + agent-browser
  走通拖入 / 选文件 / 灯箱 / 说明 / 删除 / 关闭生成证据行；临时工作区验 `assets:gc` dry-run 与 `--write`；
  样例卡片测试后已恢复。

## 未发布 — 服务拖拽排序：排第一位的就是默认打开的那个

- **需求**（2026-11-14，用户）：同一个工作区里多个服务要能拖拽排序，用「谁在上面」决定默认打开哪个；
  服务拉起来之后应该直接打开前端，而不是反复打开后端。
- **口径**（本轮拍板）：① 拖拽放在面板侧栏的服务列表（截图那一块）；② 拉起 / 重启完成后**自动打开**
  默认服务；③ 默认规则**严格**——第一位打不开就不打开，不顺延到别的服务。
- **落点**：`web/index.html`（侧栏行拖拽 + 写回 + 「默认」标记）、`lib/client.js`
  （`openDefaultAfterStart`、选中记录带「当时的第一行」）、`scripts/dev-client-mock.mjs`（改断言 + 顺序 / watch / 整批失败三条新断言）、
  `serve.mjs`（样例服务器补 `PUT /api/services`、HTML 注入写令牌）。
- **改法**：
  - 侧栏服务行加 `draggable` / `data-svc-id`，第一位带一枚克制的「默认」标记；落点用行的上/下 2px
    高亮。拖拽期间 `paintServiceBlocks()` 空转——5s 状态轮询重画会换掉节点，drag 会话直接断；松手后
    清标记、补画一次。
  - 写回复用 `PUT /api/services`：只发配置字段（status / pid 这些探活结果不落盘），先乐观更新
    `p.card.services` 与 `serviceMap`，服务端 `normalizeServices` 校验后原子写；失败回滚并 toast。
  - 启动器 `pickSelectedRow` 的选中记录从 `serviceId` 变成 `{ id, first }`：面板里拖过顺序、第一行变了，
    旧的手动选中自动作废，回到「第一位 = 默认」。
  - `startAllServices` / `restartAllServices` 成功后调 `openDefaultAfterStart`：700ms 轮询等第一位
    「真的能访问」再开（dev server 从 spawn 到监听端口要几秒），预算 15s；第一位是 watch / 没有地址时
    立刻放弃并在按钮 note 里说明原因。跨项目批量拉起（面板工具栏）不自动开 tab，避免一次开好几个项目。
- **边界**：排序同时决定 start-all 的 spawn 顺序（数组顺序），但它只是先后，不是依赖编排；默认标记只出现
  在面板侧栏那份列表（详情列不开拖拽）。
- **验证**：`npm run mock:client` 全过（含新增「顺序翻过来后旧选中作废」「第一位是 watch 时不自动打开、
  也不顺延」「start-all 整批失败时不自动打开」）；`npm run preflight` 全绿；独立样例服务器（`node serve.mjs`）上用 Playwright 合成 HTML5
  拖拽：顺序互换、「默认」标记跟着第一位、刷新后仍是新顺序，截图核对侧栏排版。

## 未发布 — 菜单顶部加「拉起全部服务」：不用再进面板补拉起

- **需求**（2026-11-08，用户）：有时候某个服务挂掉了，得进闭环面板才能全部拉起；菜单最上方加一颗
  **拉起全部服务**。
- **落点**：`lib/client.js`（把 start-all 那段抽成可复用动作 + 菜单顶部动作项）、
  `scripts/dev-client-mock.mjs`（断言）。
- **改法**：
  - 原来只在「选中项离线」时走的那段 start-all 抽成 `startAllServices()`：发
    `POST /services/start-all {file}` → 探活 → 按结果给 ok / error 文案；主按钮回落与菜单项共用一份，
    不再有两份会漂移的启动逻辑。
  - 菜单顺序：**拉起全部服务** → 关闭并重新打开服务 →（分隔线）服务选择 →（分隔线）关闭所有服务。
  - 没有掉线服务时置灰（title「所有服务都在线」）；没写令牌、或服务状态还没读到时也置灰并说明原因。
- **边界**：只拉当前项目；在线的服务由 start-all 自己跳过，不会被重启；拉起后选中的那条如果因此在线，
  主按钮自动从「服务」翻回「打开服务」。
- **验证**：`npm run mock:client` 新增 5 条断言（顶部第一项是它、全在线置灰、有掉线可点、发 start-all
  且带 file、不开 tab、拉起后回到「打开服务」）；`npm run preflight` 全绿；预览截图核对了菜单顺序与层级。

## 未发布 — 服务菜单改成选择器：先选中，再用主按钮打开

- **需求**（2026-11-08，用户反馈）：菜单里那几条不该是「点一下就开」，应该是**选中**——选中某个服务后，
  外侧「打开服务」开的就是它。服务行是选择项，不是动作项。
- **口径**（本轮拍板）：只能选具体服务（没有「全部」选项，默认选中第一条）；主按钮文案不变，选中项只在
  菜单里打勾；选中的服务没在线时，主按钮回落到「把本项目全部拉起」。
- **落点**：`lib/client.js`（`Launcher` 菜单行 → `menuitemradio`、主按钮读选中项）、
  `scripts/dev-client-mock.mjs`（断言改写）。
- **改法**：
  - 选中态存 `serviceSelection: Map<file, serviceId>`——按项目各记一条，切会话不丢，刷新页面回到默认。
  - 菜单中段改成一组 `role="menuitemradio"` + `aria-checked`：左侧 14px 勾选槽位（选中绿勾 + 加粗），
    离线项右侧标「未在线」但**仍可选**——选中它只是让主按钮走拉起，不是禁用。
  - 主按钮：选中的能开就只开它（`openServiceUrl` 一次）；不能开就走原来的 `start-all`。
    按钮文案跟着选中项的状态切（`打开服务` / `服务`），文案本身不跟服务名变。
  - 「关闭并重新打开服务」「关闭所有服务」保持点击即执行，与选择行用分隔线分开。
- **边界**：没选过、选中的服务被删掉、只配了一个——都落到服务列表第一条，主按钮永远有明确对象；
  选择不写盘（刷新页面后回到第一条）。
- **验证**：`npm run mock:client` 改写 12 条断言（动作项 / 选择项分离、默认选中第一条、离线可选并标「未在线」、
  点选不发请求也不开 tab、选中态跨菜单打开保持、选中离线时回落到 start-all、拉起后主按钮只开选中的那个）；
  `npm run preflight` 全绿；从源码抽出 `LAUNCHER_CSS` 的浅色预览核对了勾选态 / 未在线标记 / 标签对齐。

## 未发布 — composer 的「打开服务」加下拉：重启 / 按服务打开 / 全部关闭

- **需求**（2026-11-08，用户截图圈出「打开服务」）：右侧要加一个选择三角，点开能选
  「关闭并重新打开服务 / 打开 XX 服务 / 关闭所有服务」——服务一多，每次都只能「全部打开」不够用。
- **落点**：`lib/client.js`（`Launcher` 改分裂按钮 + 菜单）、`lib/index.js`（`POST /services/stop-all`
  支持按项目收窄）、`scripts/dev-client-mock.mjs` 与 `scripts/services-batch-mock.mjs`（断言）、
  `README*.md`（按钮说明）。
- **改法**：
  - 主按钮行为不变（有在线 → 每个各开一个 tab；没有 → `start-all`），右侧新增一颗 16px 小三角，
    `aria-haspopup="menu"` / `aria-expanded`，配色与禁用口径跟主按钮的 `data-tone` 一致。
  - 菜单四条：**关闭并重新打开服务** = `stop-all` → 等探活确认端口真的空出来 → `start-all`
    （409 端口冲突自动重试一次，避免杀完立刻拉起判成自己的冲突）；**每个登记服务一条「打开 XX」**
    （只开这一个，没在线 / 没有 http(s) 地址的置灰并给出原因）；**关闭所有服务** = 第一次点只翻成
    「再点一次确认关闭」，菜单收起或重开即作废，防误点杀进程。
  - 菜单是 `position: fixed` + 打开时 `popover="manual"` 提到 top layer，composer 任何祖先上的
    overflow / transform 都裁不到它；没有 popover API 的浏览器退回普通 fixed 定位。
    点外面 / Esc / 窗口 resize 都收菜单。
  - 宿主：`/services/stop-all` 新增可选 `file`——只杀该项目的端口、只清该项目的 procs 记录；
    不传 `file` 时不筛，面板「一键关闭」仍是原来的全局语义。
  - 旧宿主护栏：`/api/health` 增加 `client.servicesScoped`。刷新页面拿到新 client、host 半还没重启时，
    旧路由会**忽略** `file` 直接全局关停；client 探不到这个能力位就把「重启 / 全部关闭」置灰并说明原因，
    只留不需要宿主支持的「打开 XX」。
- **边界**：项目没有服务配置时整张卡只留「闭环」，不出现永远禁用的小三角；没有写令牌时
  重启 / 全部关闭置灰，「打开 XX」仍可用（开页不需要令牌）；两个项目配了同一端口时项目级关闭
  无法再细分（端口上只有一个进程）。
- **验证**：`npm run mock:client` 新增 18 条断言（小三角语义与 aria、菜单项顺序、离线置灰、
  单个打开只开一个 tab 且不调 start-all、二次确认不点则不请求、确认后 stop-all 带 file、
  重启顺序 stop→start 且都带 file、Esc 收菜单、宿主能力位探测）；`npm run mock:services-batch` 新增 4 条
  （stop-all 带 file 只处理该项目 / 不碰别的项目 / 未知 file 404）；
  `npm run preflight` 全绿；从源码抽出 `LAUNCHER_CSS` 做的浅色预览截图核对了收起态与展开态。
  **client 半刷新页面即可；新增的 host 路参数要重启 DSH 才生效。**

## 未发布 — 面板整体 UI/UX 重做：数据终端方向

- **背景**（2026-11-06）：面板能干活，但字号 15 种（最小 9.5px）、圆角 12 种、颜色以硬编码为主；
  右侧概览把每条泳道撑到 790px，1600px 屏一屏只看得到 1 条；窄屏工具栏被裁，状态色铺满整张卡片。
- **落点**：`web/index.html`（设计令牌 / 布局 / 卡片 / 侧栏 / 详情 / 双主题）、
  `serve.mjs`（新增 `/api/prompts`，离线样例也能预览 prompt）、`README*.md` + `assets/`（截图重拍）。
- **改法**：
  - 令牌：字号收敛到 6 档（11/12/13/15/18/24），圆角 4 档；正文 13px，标签 12px；
    深色改「地面 #171719 → 泳道 #131217 → 卡片 #1b1a1f → 悬浮 #212023」，浅色改暖纸面。
  - 布局：侧栏绝对定位并独立滚动，泳道高度跟随画布（790 → 330px），一屏 2.5 条；
    状态色只保留 6px 圆点 / 2px 轨道 / 小标签，卡片不再整卡着色。
  - 工具栏：14 个常驻控件收成 6 个 + `···` 溢出菜单，1280px 不再横向裁切。
  - 侧栏：健康度 → 事实行 → 操作 → 下一步 → 风险，时间/趋势/经验收进「更多指标」折叠。
  - 文档：README 截图从 v0.12 更新到 v0.22。
- **验证**：`npm run preflight` 绿；`npm run check` health/panel/registry 均 200；
  design-taste `inspect.mjs --app` 0 FAIL（1 WARN：63% 文本 <13px，剩余为 ID / 状态标签等元信息）；
  1600 / 1280 两档宽度 × 深浅双主题逐张检查。

## 未发布 — 服务收集预览：拆分按钮 + 全选 / 取消全选

- **需求**（2026-11-05）：预览顶部的「丢弃并重新收集」把两件事捆在一起——想清空重来和想重跑 AI
  是两种意图，拆成「移除所有」和「重新收集」；列表下方再补「全选 / 取消全选」，逐条勾选太慢。
- **落点**：`web/index.html` 的 `openServicesPreview` / `collectServices` + `lib/index.js` 的失败草稿处理。
- **改法**：
  - 顶部拆成两键：**移除所有** = 列表清空 + 弹窗留在空态 + 草稿整份作废；**重新收集** = 关窗直接重跑 AI，
    不清旧草稿（`collectServices(p, { force: true })` 跳过「恢复上次草稿」）。
  - 底部加**全选 / 取消全选**：只切勾选，不删条目、不动草稿；全部移除后这排按钮和「移除所有」一起隐藏/置灰。
  - 宿主：收集失败时若本地已有可用草稿就保留它（`saveCollectFailureDraft`），只把原因挂在 run 上 toast——
    兑现「旧草稿保留到新结果成功，草稿只由移除所有或写回清掉」。
  - 空态文案与提示同步改成新按钮名。
- **边界**：移除所有不清已写回的卡片；重新收集失败后重开「服务信息收集」还能恢复旧结果。
- **验证**：`npm run mock:services` 扩到 58 项（重新收集成功覆盖草稿、失败保留旧草稿）；
  `npm run preflight` 全绿；浏览器实测全选/取消全选、移除所有（空态置灰 + 草稿删除）、
  重新收集（旧草稿保留、新会话已发起）。

## 未发布 — 服务收集不再受并发上限限制，也不占节点会话名额

- **问题**（2026-11-05）：节点会话正在跑（默认 3）时点「服务信息收集」，直接报
  「收集发起失败：并发已达上限 3（有会话在跑），先等一个结束」。收集只是读一遍项目、写草稿，
  不该被并发卡住；再多收几个也不该反过来占掉节点会话的名额。
- **落点**：`lib/index.js`（收集路由去掉 429、`/api/run` 的名额核算排除收集会话）、
  `web/index.html`（面板 `liveRunCount` 同口径）。
- **改法**：
  - `/api/services/collect`：删掉 `active >= MAX_CONCURRENT` 检查，只剩「同一项目串行」409。
  - `/api/run`：并发名额只数节点会话，`isServiceCollectRun`（`nodeId === 'services-collect'` 或
    `taskId === 'collect-services'`）的会话既不受限也不占名额。
  - 面板：`liveRunCount()` 跳过收集会话，「并发已满」标记只在节点会话真的满时出现；
    `ROTATION_MAX_CONCURRENT` 保留给节点会话。
- **边界**：同一项目仍一次只跑一个收集（避免两个会话抢写同一份草稿）；节点会话仍限 3（环境变量可调）。
- **验证**：`npm run mock:services` 扩到 55 项（3 个收集同时在跑仍可发起、收集不占名额、
  节点会话仍 429）；`npm run preflight` 全绿；dev-host 实测 3 个节点会话在跑时收集返回 200。

## 未发布 — 服务收集预览支持逐条移除 + 「丢弃并重新收集」

- **需求**（2026-11-05）：对收集结果不满意时只能取消勾选，条目仍留在预览和落盘草稿里，重开还会恢复；
  也没法整份丢掉重跑，只能等下次清掉草稿。
- **落点**：面板 `openServicesPreview`（`web/index.html`）+ 宿主 `DELETE /rotation/api/services/collect`（`lib/index.js`）。
- **实现**：
  - 预览每条加「移除」：从预览列表拿掉，同时 `DELETE ?file=&id=` 删掉草稿里的那条（生成时间 `at` 保留原值）；
    同步失败只 toast，不回滚——行已经没了，可用「丢弃并重新收集」兜底。
  - 预览顶部「丢弃并重新收集」：`DELETE ?file=` 整份作废 → 关窗 → 重新发起 AI 收集（解决「有草稿就一直恢复旧结果」）。
  - 全部条目移除后「写回 services」置灰；`askConfirm` 每次开窗都还原 `disabled`，不影响别的弹窗。
  - 移除 / 重画前先快照输入框（url + 四格平台命令）与勾选态，编辑不因重画丢失；探活结果按 uid 缓存，不重复发请求。
- **边界**：删除只动草稿，不碰已写回的卡片；没草稿 / 重复删同一条 / 删不存在的 id 都幂等回 200。
- **验证**：`npm run mock:services` 扩到 52 项（逐条移除、`at` 不变、重复移除幂等、最后一条自动作废整份、整份作废）；
  浏览器实测预览逐条移除 → 空态置灰 → 丢弃并重新收集 → 草稿删除且新会话已发起 → 确认写回进卡片；
  `npm run preflight` 全绿。

## 未发布 — 会话对话框右下角双按钮卡片：一键起服务 / 展开闭环

- **需求**（2026-11-05）：在会话 composer 的模型选择器左边加一张卡片：快速拉起当前项目的服务、
  直接定位项目当前的能力闭环，省掉「切面板 → 找项目 → 找服务 / 找节点」的来回。
- **落点**：宿主 `conversation.input.right`（渲染在 `conversation.input.model` 之前，即截图红框）；
  client 半只加一个 cell，不替换任何自带控件。
- **实现**：
  - host：新增 `GET /rotation/api/session/context?sessionId=`（`lib/context.mjs`）。会话 → cwd 四级回退
    （`ctx.sessions` → `ctx.workingDirectory` → `session.header.cwd` → `workspace.json` 的 `sessionIds`）
    → 本机注册表最长祖先匹配；服务概览只用配置算 `{total, startable, hasUrl}`，**不探活**。
    `inject` 增加 `sessions` / `workingDirectory`，`/api/health` 增加 `client: { token, context }`。
  - 写令牌：`webServer.tapIndex` 把 `window.__ROTATION_TOKEN__` 与 `__ROTATION_API_ABS__` 注入 DSH 首页
    （旧宿主没有 `tapIndex` 时只禁用「服务」，闭环不受影响）；`needsWriteToken` 的跨源防护不变。
  - client：注册 `conversation.input.right` 的 `rotation-launch` cell。「服务」调
    `POST /services/start-all {file}`（只拉当前项目，端口冲突整批拒绝，已在线跳过）；「闭环」调
    `layout.selectPanel('rotation')`，面板以 `?view=focus&project=…&current=1` 挂载。
  - 面板：`currentNodeOf()`（运行中 → 可开工 → 里程碑根）+ `focusCurrentLoop()` 滚动并短暂高亮；
    `rotation-focus` 消息与 `?current=1` 共用同一条定位逻辑；嵌入态显示「← 回会话」。
- **边界**：工作区没登记成项目 → 整张卡不渲染；项目没服务 / 当前平台没启动命令 → 「服务」禁用并给原因；
  语音输入展开时 `standardControls` 被宿主收起，卡片随模型选择器一起隐藏；worktree 落在项目目录外时
  匹配不到（已知限制，后续可用 git common dir 扩展）。
- **验证**：`npm run mock:context`（路径匹配 / 四级回退 / 服务概览 / 三种响应）、
  `npm run mock:focus-current`（定位优先级 + 源码接线）、`npm run mock:client` 新增 composer 卡片断言
  （注册、隐藏、两颗按钮、start-all 带令牌、切面板、回会话）；`npm run preflight` 全绿。
  **host 半需要重启 DSH 后生效；面板侧刷新即可。**

- **追加（同日，用户反馈）**：服务已经在跑、换一条会话再看时，按钮却显示「失败」（`start-all` 会对
  「进程还在但端口没听」的服务报「已在运行（pid …）」）。现在按实况切换：
  - 有任意服务在线 → 按钮变「打开服务」，点击在**右侧内嵌浏览器**里给每个在线服务各开一个 browser tab；
    右栏起不来才退主区内嵌页，绝不弹系统浏览器。
  - 启动时遇到「已在运行」但探到端口在线 → 按在线处理，不再显示失败。
  - 项目没有服务配置 → 只留「闭环」按钮，不给永远禁用的按钮。
  - 实现：`lib/client.js` 把开页逻辑抽成 `openServiceUrl()`，面板消息通道与 composer 卡片共用；
    卡片用 `GET /services?file=` 异步探活（>10s 或首次点击才重查），在线就切「打开服务」，没有在线才
    走 `start-all`。**只改 client 半，刷新页面即可，不用重启 DSH。**
  - 验证：`mock:client` 新增「打开服务」标签、点开不调 start-all、每个在线服务一个 tab、
    「已在运行」不再失败、无服务只留闭环共 6 条断言。

- **追加（同日，配色）**：拉起态（电源图标）与打开态（右栏面板图标）换成不同形状，不读文字也能分开；
  状态色改为「状态色 62% + 次级文字色」的低饱和混色（打开 = success 绿，拉起 = 中性灰），
  再配 7% 的极浅底色，悬停只加深一点。注意 `brand-primary` 在这套主题里是黑白对比色，不能当蓝色用。
  不再用高饱和主色，避免和模型选择器 / 发送按钮抢注意力（暗色主题同样成立）。
  验证：`mock:client` 新增图标形状、`data-tone`、低饱和 CSS 三条断言；浅色/深色预览截图各过一遍。

- **追加（同日，性能）**：切会话后服务状态要等 `/services` 探活回来才从「服务」翻成「打开服务」。
  改成内存缓存先行：`statusCache` 按卡片文件缓存实况，切会话首帧直接用缓存渲染（0 网络等待），
  后台复核 + 挂载期间每 5s 轻量刷新；点击时缓存超过 10s 才补一次。同一项目的会话来回切不再闪错状态。
  验证：`mock:client` 新增「预热缓存 / 切会话首帧用缓存（状态请求挂起）/ 后台复核按实际更新」三条断言。

## 未发布 — 服务收集支持 watch：小程序 watch 不再被过滤掉

- **问题**（2026-11-04，english-chunk）：点「服务信息收集」，候选里永远只有 api / h5 / site，
  小程序 watch 一条都不出现。
- **根因**：三层过滤各挡一次，缺一不可——`lib/prompt.mjs` 第 7 条写死「小程序 watch、纯构建不算服务」；
  `lib/services.mjs` 的 `normalizeServices` 要求 `url` 必须是 http(s)，无 url 直接丢；
  `lib/core.mjs` 的卡片校验同样把 `url` 当必填。面板侧还有两处同假设：
  预览确认 `if (!url) return`，服务块 `svc.url.replace(...)` 默认 url 一定存在。
- **修**：服务新增可选 `kind: "watch"`（长跑构建/开发进程，没有端口）。
  - `lib/prompt.mjs`：服务分 http / watch 两类，小程序 watch 必须列出（`kind: "watch"`、不写 url）；上限 4 → 6。
  - `lib/services.mjs`：`normalizeServices` 保留 watch；`list()` 跳过 HTTP 探活；`view()` 给 watch 独立状态 `watch`。
  - `lib/core.mjs`：watch 不要求 url，但必须有 `start`。
  - `lib/index.js`：`/services/probe` 对 watch 返回 `skipped`，不再 400。
  - `web/index.html`：watch 服务块不渲染地址链接、运行态隐藏「打开 / 复制地址」；预览行不显示 url 输入、不探活；确认时允许无 url。
  - `rotation-card-spec.md`：补 `kind` 字段、watch 语义与状态说明。
- **验证**：`npm run mock:services` 43/43（新增「watch 无 url 也保留」「watch 探活跳过」「列表状态不探活」三条断言）；
  `node validate-rotation.mjs` 通过；`npm run lint:plugin` 全绿。
  **host 半需要重启 DSH 后生效；面板侧刷新即可看到新渲染。**

## 未发布 — 打开服务先落到该项目工作区的会话，多项目并行不再串台

- **问题**（2026-11-04）：面板点服务的「打开」，页面会开在**当前这条会话的右栏**。面板是主区页面，
  本身不绑定会话，所以你在 A 项目的会话里点了 B 项目的服务，B 的页面就落进 A 的会话——
  多项目并行时打开的服务和内嵌浏览器对不上工作区。
- **诊断**：`rotation-open-url` 只带了地址，`lib/client.js` 拿到后直接
  `sidebarRight.openTab('browser')`，而 `openTab` 的落点由 `sidebarRight` 的 on-screen 会话决定；
  面板这一侧从头到尾没说过「这个服务属于哪个项目」。
- **修**：面板点「打开」时先问 `/api/sessions?file=<项目>`（该项目工作区 mtime 最新的会话），
  把 `sessionId`（没有会话时带 `workspaceId`）随消息发给宿主。client 半先
  `uiWorkspace.openSession(id)` 把主区切过去，**再**开右栏 tab；一条会话都没有的工作区用
  `uiWorkspace.connectWorkspace(workspaceId)` 新建一条再切（`/api/sessions` 新增 `workspaceId`
  字段，由 host 的 `workspaceRegistry.resolveByPath` 解析）。切会话与开 tab 之间靠
  `sidebarRight.screen()` 轮询确认主区真的换了会话——早一帧开 tab 会开在旧会话的右栏。
  拿不到 `uiWorkspace` / 切不过去时退回「用当前会话打开」并把原因写回提示，不阻断操作。
- **验证**：`npm run mock:client` 新增 6 条断言（先切后开、按 workspaceId 新建、切换失败回退）；
  `npm run mock:session` 新增 `/api/sessions` 带 `workspaceId` 的断言；`npm run preflight` 全绿。
  真机验证需要重启 DSH 让 host 半重新加载（面板侧刷新即可）。

## 未发布 — Windows 一键拉起不再弹控制台黑窗，停止改整树结束

- **问题**（2026-11-03，Windows）：面板点「启动」会弹出一个空的 Windows Terminal / conhost 窗口。
  根因是 host 用 `spawn(cmd, { shell: true, detached: true })` 拉起服务，而 DSH Desktop 宿主本身
  没有控制台——Windows 只能给这个控制台子进程新建一个窗口。同一处的 `detached` 在 Windows 也换不来
  POSIX 的进程组语义：`process.kill(-pid)` 永远失败，`stop()` 只杀到外层 `cmd.exe`，pnpm / node
  孙进程继续占着端口，面板再点「启动」就报冲突。
- **修**：`lib/services.mjs` 的 `start` / `build` 加 `windowsHide: true`；Windows 上不再传 `detached`
  （顺带避开「detached + 管道 stdio 吞输出」的老坑）；`stop` / `dispose` 在 Windows 改走
  `taskkill /PID <pid> /T /F` 整树结束，POSIX 仍是 `SIGTERM` 进程组 → 3s → `SIGKILL`。
  `serve.mjs` 的两处 spawn（服务拉起、`dsh --profile headless`）与 `lib/index.js` 的 `zstd` 兜底
  同步加 `windowsHide`。
- **验证**：新增 `npm run mock:svc-console`（17 条断言：win32 spawn 选项、`taskkill /T /F` 参数、
  darwin 进程组信号、dispose 整树、未跑服务 404）。真实「无控制台宿主」复现：旧写法新开 2 个窗口
  （`CASCADIA_HOSTING_WINDOW_CLASS` + `PseudoConsoleWindow`），新写法 0 个；`npm run preflight` 全绿。

## 0.22.0 — 零散但确定的小修：`docs/backlog.md` 第五节 10 条全部收口

- **计划书校验不再判已退役的 `support`**（`lib/core.mjs`）：每次写 `capability.plan` 都吐一条
  「只有支撑项挂计划书」的假警告，而 `checkPlan` 从没对真正被读写的 `capability.plan` 跑过形状校验。
  改成 `capability` 后两个方向都对：`capability.plan` 不告警，`exec.plan` 仍正确告警。
- **失败提示可回看**（面板 `toast`）：原本所有提示共用一个绿点 + 2.4s，连点两下前一条被顶掉。
  现在失败标红、停 8s、可点掉，并在顶栏留一条「⚠ 最近一次失败」，直到你点开看完整原因；
  成功提示仍是 2.4s 轻量。判定用文案关键词，需要时可显式传 `toast(msg, 'error' | 'ok')`。
- **顶栏「数据 · 时间」不再说谎**：初值原本取 `cards.js` 样例里的 `updated`，而且只有手动刷新会重设。
  现在统一成 `markDataStamp()`：首次载入、手动刷新、自动刷新都走它，没连上显示「—」。
- **刷新按钮有进行态**：串行三请求期间 `disabled` + `aria-busy`，连点不再叠请求。
- **候选池分清「读失败」与「真空池」**：先开窗给「读取中」，读完分三态；读失败显示原因和「重试」，
  不再把接口异常吞成 `[]` 后统一写「已清空」。
- **会话入口不再是死链**：信息列「会话 ↗」与聚焦视图原本只弹「原型未接宿主」。现在接真实的
  `/api/sessions` 列表，点一条切回该会话（独立打开面板时退化为看全文）。
- **全局搜索**：顶栏搜索框（Ctrl/⌘+K 聚焦、Esc 清空）按标题 / id / 证据 / 指标 / 实现思路 /
  阻塞反馈过滤泳道，命中节点描边，提示条给命中数；不额外打接口。
- **`失败处理` 块 + 三方标签一致性断言**（prompt-audit §5 的落地部分）：`失败处理` 写进「生成计划」
  （每步失败怎么判定、验证不过先修到过、修不动就收住说明）；`lib/prompt.mjs` 的 `BLOCK_LABELS`、
  `docs/prompts.md` 的标签清单、面板 `PROMPT_BLOCKS` 三份改成由 `mock:prompt` 直接读文件比对；
  退役的 `场景` / `验收` 从允许标签里清掉。
- **写接口要令牌**：CORS 原本 `*`、`x-rotation-token` 只写在声明里没人读，本机任意网页能跨源调
  `stop-all`（按端口杀进程）/ `probe` / `run`。现在令牌每进程随机生成、只注入插件托管的面板 HTML
  （同源策略保护），浏览器发起的 http(s) 跨源写无令牌一律 403；非浏览器客户端与 `dsh-app://` 外壳放行，
  `ROTATION_TOKEN` 可固定。**读接口仍开放**——本机任意页面仍能读卡片内容，README 里写清了这条边界。
  新增 `npm run mock:auth`（10 项断言，起真 dev-host 打真 HTTP）并接进 `preflight`。
- **条目删除补键盘路径与撤销**：字段编辑器条目行的 × 原本只有长按、且长按对它其实无效。
  现在 Enter/Space 与 Delete/Backspace 都能删，删完 6s 内可撤销；长按只对树节点生效。
- **顺带修掉两个 pre-existing 问题**：注册表 mock 把「另一台机器」写死成本机真存在的路径（7 项长期红）；
  Windows 上「一键编译」因 `detached: true` + 管道 stdio 拿不到任何输出。
- **验证**：`npm run preflight` 全绿（新增 `mock:auth`、`mock:prompt` 新增三方标签与失败处理断言）。

## 0.21.0 — 回流闭环：复盘写下的经验开始被下一次会话读到

- **问题**（2026-11-03，三轮只读审计 + `docs/prompt-audit.md` §1.5 第 5 条）：`milestone.lessons`
  只写不读——`applyActionResult` 把反馈提炼的经验落进卡片，面板信息列也显示「经验积累 N 条」，
  但 `composePlanPrompt` / `composeExecPrompt` 的背景完全不注入它，也不注入上一次执行的结果。
  于是经验是一次性消耗品：同一个坑重开一个能力闭环还会再踩一遍。
- **修**：`lib/prompt.mjs` 新增 `refluxLines()`，三个动作 prompt 的 `背景` 补两段——
  - `已有经验`：先取 `from` 前缀 = 本能力闭环 id 的（相关性高），其余按 `at` 倒序补齐；
  - `上次执行`：最近一条**执行类**记录（`action` 为空或 `exec`；计划 / 反馈记录不算），
    摘要优先 `proof`，失败时用 `error`——只取 `proof` 会让最该进下次计划的失败原因消失。
  - `composeReflectPrompt` 看满 5 条已有经验当去重边界（提炼产出上限就是 5 条）；
    `reflux: 0` 时仍表示关掉。
- **注入不是装饰**：三个动作的指令块各加一行要求引用它（计划「写清这次怎么避开」、
  执行「先按已有经验处理」、提炼「已经有的不要重复输出」）。只加背景不要求引用，等于把上下文当噪声。
- **预算**：默认 3 条经验、单条 70 字、记录摘要 90 字，整段注入 ≤320 字（有断言守着）。
  `plan` 的字数上限因此从 1500 提到 1800；`exec` / `reflect` 按 1200 收（实测 740 / 487）。
- **配置**：`prompt_context.reflux`（节点级或卡片级）调条数，`0` 关闭。
- **修一个静默失效的测试**：`scripts/prompt-mock.mjs` 的动作 prompt 断言仍判 `node.kind === 'support'`，
  而 `support` 在 0.15.0 就退役了——整段从未执行过（输出「0 条动作 prompt」而无人发现）。
  改成 `capability` 后一次跑出 42 条动作 prompt；长度上限改为按 action 分开（`ACTION_MAX`）。
- **新增** `docs/backlog.md`：把本次审计里没进本轮的 ~25 条发现按闭环分组留档，
  每条带证据位置与「必须现在 / 可延后」，避免以后再从头盘点一遍。
- **验证**：`npm run mock:prompt` 新增 14 条回流断言（本闭环经验优先、默认 3 条、`reflux=0` 关闭、
  注入预算、三个动作各自都带回流且 lint 仍全绿）；`npm run preflight` 全绿。

## 0.20.8 — 陈旧计划记录不再把能力闭环锁死

- **症状**（2026-11-03，用户截图）：能力闭环「切分真实语料并产出词块卡」永远「规划中」，
  底下的计划记录 `…-c1-1-p1` 写着「进程已不在」，却既不能重跑也不能放弃，能力闭环的「完成」也不出现。
- **根因（两条叠加）**：
  1. `reconcileOrphans` 只收 `session.host === 本机` 的记录，而 11-01 之前写下的记录没有 `host` 字段
     → 永远被跳过，`session.status` 永远停在 `running`；
  2. 面板的 `recordFailed` 只认 failed / cancelled / abandoned + error，`running` 不算 →
     重跑 / 放弃按钮不出现；同时能力闭环因为「有未关闭子记录」不给「完成」→ 整条分支死锁。
- **修**：`recordFailed(n, p)` 多认一种：`session.status` 是 running / starting、但本机进程里没有对应 run
  （即面板已经显示「进程已不在」）也算需要人工处理 → 重跑 / 放弃立刻出现。
  **不做自动判死**：缺 `host` 时无法区分是哪台机器发起的，误伤另一台正在跑的长会话代价太大，
  这一类只给人工出口（与用户确认的口径一致：不加批量放弃、能力闭环仍人工「完成」）。
- **验证**：种子卡（running + 无 host）→ p1 出现「重跑 / 放弃」→ 放弃后 p1 关闭并写
  `outcome=abandoned`、`proof=放弃：…` → 能力闭环「完成」解锁 → 点完闭环、里程碑进「确认达成」；
  `npm run preflight` 全绿。

## 0.20.7 — 服务信息收集挂上 preset，Makefile 才真的读得到

- **症状**（2026-11-02，用户截图）：重新收集 english-chunk 的服务，还是空的；会话原文是
  「this session has no tool that can read file contents or run shell commands… I won't guess」。
- **根因**：`runner.start` 的 `mountPreset` 只在 `mode === 'plan' || 'goal'` 时为真，而「服务信息收集」走
  `mode=message` → 裸会话，profile 根上没有任何 `read` / `bash`。提示词再细也没用——它读不到文件，
  只能拒答；拒答正文又被当成 JSON 解析，草稿自然是空。
- **修**：`POST /api/services/collect` 显式传 `mountPreset: true`，与计划 / 执行会话同一套 agent preset。
  模型若仍按契约报错（`{"error":"…"}`），`collectedErrorOf()` 把原话写进草稿 `error`，面板显示真原因。
- **提示词按实际写法重写**（english-chunk 这类：组合 target + 变量端口 + 子目录 Makefile）：
  - `ls Makefile makefile GNUmakefile` → `grep -n "^[A-Za-z0-9_.-]*:" Makefile` 列 target，`.PHONY:` 那行就是全部入口；
  - `make -n <target>` 展开真实命令（dry run 不执行），组合 target 顺依赖再看一层；
  - 子目录 `api/Makefile` 单独读；端口从 Makefile 变量 / README 端口行 / `vite.config.*` 三处取并写进 evidence；
  - 明确「只跑只读命令、不要执行 make dev/pnpm dev」与「必须真读过文件，否则不要写这条」；
  - 小程序 watch、纯构建、代码生成不算服务（最多当 build 候选）。
- **验证**：mock:services 40 项全绿（新增「收集会话挂了 agent preset」「模型报错原话透传」两项）；
  prompt-mock 新增 6 条断言（读取命令、组合 target、端口三处、error 逃生口、小程序判据）；
  用真实 english-chunk 跑提示词里的命令，得到 `run-api`（8080）/ `run-web`（5173）/
  `build-api`（`cd api && make generate && go build -o server ./cmd/server/main.go`）；`npm run preflight` 全绿。

## 0.20.6 — 服务按钮拆成停 / 跑两态：同一套三列网格，切换不跳动

- **要求**（2026-11-02，用户截图 + 原话）：服务停止时不需要「打开」和「复制地址」（没起来时没东西可开），
  改成「复制命令」；起来之后「启动」消失、换成「打开 / 停止 / 复制地址」；两种状态按钮大小与分布必须一致，
  文字变化也不能让按钮跳动；「一键拉起」这个名字可以调。
- **布局**：`.svc-acts` 改成单列叠放容器，里面两个 `.svc-acts-layer` 用 `grid-area:1/1` 叠在同一格；
  每层自己是一套 `repeat(3, minmax(0,1fr))` 三列网格。切换只翻 `data-on`，列宽 59px、行高 19px、
  整块 183×19 全程不变（真浏览器逐帧实测，切换前后 `getBoundingClientRect` 一致），换文字也不跳。
  - 停态：`启动` · `复制命令` · `编译`（没配 `build` 时第三格留空，按用户选的「固定三格」）。
  - 运行态：`打开` · `停止` · `复制地址`。
  - 切层过渡：opacity + `scale(.98)`，160ms `cubic-bezier(.23,1,.32,1)`，非当前层 `pointer-events:none`。
- **改名**：`一键拉起` → `启动`（与「停止」成对，两字在三格网格里最匀），`一键编译` → `编译`。
- **新增「复制命令」**：复制 `cd "<cwd>" && <当前平台 start 命令>`，粘到任何终端都能跑（用户选的口径）。
- **编译只在停态出现**：运行态第三格是「复制地址」；需要边跑边编译的场景暂无。
- **日志**从按钮行挪成一行文字链「查看日志」（有输出才出现），不再破坏三格网格。
- **未改**：运行中但不是面板拉起的服务（`pid` 为空）点「停止」仍会 404，只在 tooltip 里提示改用「关闭全部服务」；
  真要单点杀掉得接 host 的 `killPort`，可延后。
- **验证**：真浏览器两态截图过目；逐帧采样行高/列宽恒定；`transition` 计算值 `opacity, transform / 0.16s`；
  `npm run preflight` 全绿。

## 0.20.5 — 「一键拉起」有了四态动效：转圈 → 对勾 + 高光

- **要求**（2026-11-02，用户截图 + 原话「点击后进入加载态，完成后图标形变成对勾并闪高光」）：
  拉起按钮点下去要有个看得见的过程，成功了给正反馈。
- **四态**：文字始终是「一键拉起」，只有 11px 图标在变，按钮宽度恒定（dense 泳道里按钮已经在换行）：
  `play`（可点）→ `转圈`（接口返回就完，但保底 700ms，否则一闪而过）→ `对勾 + 一圈绿光`
  （停 1.4s 后复位）→ 回 play；失败是 `红叉 + 抖一下`（260ms）并保留上一轮的服务块红字。
- **不演假对勾**：`shell: true` 下命令不存在只会秒退（127），接口仍是 ok。给对勾之前先静默探一次状态，
  已经 `failed` 就直接进红叉；900ms 后再兜一次（起来一秒才挂的情况）。
- **状态进内存不进 DOM**：服务块每 5s 被整体重画，相位存在 `svcPhases` Map 里，重画后照旧渲染；
  一次性动画只在相位刚翻过来的 320ms 内播，轮询重画不重播（`data-anim` 门控）。
- **动画期间按钮不消失**：复核会把状态先改成「启动中」，原先这一帧会把拉起按钮换成「停止」、动画被剪断；
  改为相位非 idle 时按钮留在原位，相位结束再按真实状态重画。
- **性能/可访问性**：只动 `opacity` / `transform` / `stroke-dashoffset`；`:active` 补 `scale(0.97)`；
  `prefers-reduced-motion` 走全局 1ms 规则。
- **验证**：真浏览器记录相位时间线（loading 700ms → check 1400ms → 复位；坏命令 700ms → 直接 error，
  无假对勾）；重画后 `animation-name: none`、对勾不重播；三态截图人工过目；`npm run preflight` 全绿。

## 0.20.4 — 「打开」改成左对话 / 右页面并排：先拉右栏，再切回对话重试

- **要求**（2026-11-02，用户截图）：服务页现在占满主区，对话界面没了。期望是浏览器在右、
  会话在左，边看 UI 边把改进意见打出来。
- **根因**：`sidebarRight.openTab` 的 `require()` 要求两条同时成立——主区当前是对话
  （`sidebarRight` 只在 `activePanelId === null` 时登记 on-screen 会话）且右栏被渲染过（store 才 adopt）。
  面板本身就是主区面板，所以点「打开」时第一条必然不成立，只能退到主区页，把对话挤掉。
- **改**：
  - 先 `layout.openRightbar(true, false)`：右栏显示且**非全屏**，页面与对话并排。
  - 首次 `openTab` 抛错 → `layout.selectPanel(null)` 切回对话，按 120/260/500ms 重试三次。
  - 三次都失败才用主区内嵌页 `rotation-service`；再失败才回退系统浏览器（原因仍写进服务块）。
  - 面板等待回执从 1.5s 提到 3s，避免重试期间被误判成「宿主没响应」而抢先弹 Chrome。
- **代价**：点「打开」会离开轮转面板（主区回到对话），左栏「轮转闭环树」随时切回来。
- **验证**：`mock:client` 14 项全绿（新增「先切回对话并拉起右栏」「重试后开成右栏 tab」）；
  `npm run preflight` 全绿。真实并排效果需重启 DSH 后点一次确认。

## 0.20.3 — 「一键拉起」不再二次确认，失败原因留在服务块里

- **要求**（2026-11-02，用户截图 + 原话「一键拉起，不需要增加二次确认」）：点服务行的一键拉起，
  要直接起服务，不要再弹「平台 / 命令 / 工作目录」那个确认框。
- **改**：`svcStart` 的 `askConfirm` 拆掉，点击直接 `POST /api/service/start`；与工具栏「拉起全部服务」
  的行为对齐（那个本来就没有确认）。按钮在请求期间置 `aria-busy`，防止连点。
- **失败的出口**：去掉确认后失败只剩 2.4s 的 toast，因此新增 `svcStartFail`——缺当前平台命令、spawn 报错、
  409 已在运行都写进对应服务块（`启动失败：… · <命令>`），下次成功启动或探到在线才清。
- **补一层**：`shell: true` 下「命令不存在」不会让 spawn 失败，进程只是秒退（127），toast 会骗人说「已启动」；
  拉起后 1.2s 复核一次状态，`failed` 就把进程输出尾巴挂到服务块上（`启动失败：进程已退出：/bin/sh: … command not found`）。
- **未改**：一键编译仍保留确认（它会写产物、跑得久，误触成本高于拉起）。
- **验证**：真浏览器点「一键拉起」→ 不弹窗、直接执行，坏命令 1.2s 后服务块出现失败原因、状态转「启动失败」；
  同页点「一键编译」仍弹确认且能跑通（`echo build-ok` → 编译成功 · 退出码 0）；`npm run preflight` 全绿。

## 0.20.2 — 右栏没挂载时，服务页改在主区打开（不再落系统浏览器）

- **症状**（2026-11-02，用户贴回面板里的原文）：服务块显示
  `内嵌浏览器没开成：sidebarRight: no session surface is mounted`，页面又落到系统 Chrome。
- **根因**：`sidebarRight.openTab` 的 `require()` 读 `this.mounted`（`sessions.onScreen`）与该会话的
  adopted store——两者只在**右栏为这个会话渲染过**之后才有值。右栏一直收起时无 surface，`openTab` 必抛；
  面板拿不到任何内嵌落点，只能回退系统浏览器。
- **修**：client 半新增一个主区页 `rotation-service`（iframe 承载服务页，顶部「← 里程碑树」「系统浏览器」）。
  `openTab` 抛错 → `layout.selectPanel('rotation-service')` 切过去，页面仍在 DSH 里；
  回执多带 `mode`（`sidebar` / `panel`）。两条内嵌路径都不可用（面板独立打开、宿主缺 `sidebarRight`）才回退系统浏览器。
- **验证**：`mock:client` 12 项全绿（新增 `mode=panel`、切到 `rotation-service` 两项）；`npm run preflight` 全绿。
- **未验**：真机主区切页的观感（需要重启 DSH 后点一次「打开」）。

## 0.20.1 — 「手动新增」拉到里程碑卡上，顺手删掉没人调用的加法菜单

- **要求**（2026-11-02，用户截图）：把「手动添加能力闭环」改名为「手动新增」，并在节点卡上放一颗同样的按钮，
  免得每次加子级都要先进详情页。
- **改**：
  - 详情页那颗按钮文案统一成 `手动新增`，`title` 说明新增的是哪一级（能力闭环 / 执行记录）。
  - 里程碑卡 footer 的 lead 组（确认达成 / 生成 N 项 旁）加「手动新增」：点开只问标题，
    写完**不再弹详情页**，只 flash + 滚到新节点（`manualAddChild(pid, nid, { stayInTree })`）。
  - 能力闭环卡与执行记录卡不加这颗按钮：前者新增执行记录仍走「生成计划 / 执行计划」，后者没有子级。
- **顺手清理**：`openAddMenu` / `chooseAddMenu` / `closeAddMenu` / `addChild` 与 `#addmenu` 容器、
  `data-aim` / `data-addmenu` / `data-add` 分支全部删除——标记里早没有入口，留着是两套并行的新增路径。
- **验证**：真浏览器（dev-host + 临时卡片）点里程碑卡「手动新增」→ 填标题 → 树里多出该节点且详情页未弹出；
  详情页按钮仍显示「手动新增」；能力闭环卡上不出现该按钮；`npm run preflight` 全绿。

## 0.20.0 — 服务信息收集读 Makefile，服务块多一个「一键编译」

- **要求**（2026-11-02，用户截图）：卡片里的服务要能分析 Makefile，进而拿到启动与编译命令，
  一键拉起服务或一键编译。
- **数据**：`services[]` 新增可选 `build` 字段，形状与 `start` 一致（字符串或 `{ mac, windows, linux, default }`）；
  `checkServices` 与 `normalizeServices` 都放行它。
- **收集**：`composeCollectServicesPrompt` 的读取清单加上项目根与子目录的 `Makefile` / `makefile` / `GNUmakefile`；
  抽 target 行后 `dev|start|serve|run` 落 `start`、`build|compile|dist|package|all` 落 `build`，
  子目录的 target 只归 cwd 覆盖到它的那条服务；Windows 没有 make 时写等价命令或留空，不复制 mac 那条。
  预览弹窗多两行可编辑的编译命令（mac / windows），写回时一并落盘。
- **执行**：新增 `POST /api/service/build` 与 `createServiceRunner().build()`——一次性任务，`spawn(shell)` 后等
  退出，回 `{ ok, code, output, command, cwd, durationMs }`；同一服务编译中再点 409，缺当前平台命令 400，
  超过 `ROTATION_BUILD_TIMEOUT_MS`（默认 10 分钟）整组杀掉并报超时。面板点完弹「编译结果」看退出码与输出尾巴。
- **顺手修**：`showModal` / `hideModal` 的 150ms 关闭定时器会关掉「确认后立刻弹出的结果弹窗」（编译几毫秒就跑完，
  必现）；重开前先撤掉待执行的关闭。`platformKeysOf` 不再把空字符串算成一个平台，缺命令提示不再自相矛盾。
- **验证**：`mock:services` 36 项全绿（新增 build 归一化、编译成功/失败退出码、重复点击 409、缺平台拒绝、
  `POST /api/service/build` 端到端）；Playwright 真浏览器点「一键编译」→ 确认 → 结果弹窗显示
  「编译成功（退出码 0）· make build · build ok -> dist/」；`npm run preflight` 全绿。

## 0.19.1 — 还是开系统浏览器：拆掉 `sidebarRightTabs` 前置闸，失败原因留在服务块里

- **症状**（2026-11-02，用户截图）：重启 DSH 后点「打开」，页面仍落在系统 Chrome，面板没有任何提示。
- **根因（两层，缺一不可）**：
  1. client 半拿 `ctx.get('sidebarRightTabs')?.get('browser')` 当**前置闸**——这个注册表在插件 ctx 上拿不到
     （或 browser kind 没注册）就直接判死、回 `ok:false`；而 `ui-sidebar-browser` 自己的启用条件是
     `ctx.get('profileContext')?.name !== 'desktop'` → 禁用（见 `dsh-web-app` 的 bundle patch），
     一旦禁用就没有 `browser` 这个 kind，前置闸必然误杀。
  2. 面板 1.5s 收不到回执 → 只弹一条 2.4s 的 toast 就回退系统浏览器；原因随 toast 消失，
     用户视野里只剩「怎么又开 Chrome」。
- **修**：
  - client 半不再预判：解析 `ctx.get('sidebarRight')`（兼容 `ctx.sidebarRight` 属性访问）→ 直接
    `openTab('browser', { params: { url } })`；失败时把 DSH 原文（`no tab type is registered as "browser"` 等）
    原样回给面板，不再用我们的猜测替换真实原因。
  - 面板把失败原因写进**对应那条服务的服务块**（`svcOpenFail`，随渲染常驻），成功打开后自动清掉；toast 只作辅助。
  - 本机 profile `~/.dsh/profiles/desktop/cordis.patch.yml` 显式 `disabled: false` 打开 `ui-sidebar-browser`，
    把「有没有内嵌浏览器」从隐含条件变成确定项。
- **验证**：`mock:client` 10 项全绿（新增 openTab 抛错原文回传、`sidebarRightTabs` 缺失不再提前拒绝）；
  Playwright 桩宿主 8 项 + 失败提示 2 项全绿（失败原因常驻服务块、成功时不出现）；`npm run preflight` 全绿。

## 0.19.0 — 服务「打开」改走 DSH 内嵌浏览器，宿主不支持才退回系统浏览器

- **要求**（2026-11-02，用户截图）：服务块的「打开」现在调系统默认浏览器，希望直接开在 DSH 里那个内嵌浏览器。
- **通道**：面板在 iframe 里建不了 sidebar tab，走和「查看会话」同一条路——`postMessage({type:'rotation-open-url'})`
  → client 半 `ctx.get('sidebarRightTabs')?.get('browser')` 探到 `ui-sidebar-browser` 已注册后调
  `sidebarRight.openTab('browser', { params: { url } })` → 回 `rotation-open-url-result`。
- **安全**：只放行 `http(s)`（`file:` / `javascript:` 在 client 半就被拒），沿用同源校验；`health` 后缀口径不变。
- **回退**：宿主没装 / 没启用内嵌浏览器（Web profile 默认禁用）、面板被独立打开、或 1.5s 内无回执 → 系统默认浏览器，
  并 toast 出退回原因；`window.open` 带 `noopener` 恒返回 null，所以不拿返回值判断是否被拦，只在抛错时复制地址兜底。
- **验证**：`mock:client` 新增 7 项断言（开 tab 的 kind 与 params、成功回执、未启用回失败且不调 openTab、
  非 http(s) 被拒、跨源消息忽略）；Playwright 真浏览器（仓库副本 + `serve.mjs` + 父页 iframe 桩）8 项断言全绿：
  点「打开」发出带 `health` 的地址、宿主回 ok 时不开系统浏览器、回 fail 与 1.5s 无响应两种情形都回退且提示原因；
  独立打开面板时直接走系统浏览器（1 项）。

## 0.18.0 — 会话等你选择：节点呼吸高亮 + 右下角「待处理」托盘

- **要求**（2026-11-02，用户截图）：会话卡在交互提问上时，面板要主动提示——节点高亮并闪烁、
  「查看会话」按钮高亮；再加一个悬浮的待处理会话框，点一条就直接进那条会话。
- **判定来源**：只认工具调用。`lib/runner.mjs` 新增 `INTERACTIVE_TOOLS = {ask_user_question}`；
  `tool/call` 命中就写 `run.pendingAsk = { tool, callId, at, question, options, questions }`，
  `/api/runs` 快照多两个字段 `awaiting` / `ask`（纯增量，老面板照常工作）。
  **不做**「安静太久」的启发式：宁可漏报，不把长任务误标成在等人。
- **清除时机**：用户回话（`user/message`）、新回合（`turn/start`）、回合结束（`turn/end`）、
  这次工具调用返回结果（`tool/result` 且 callId 对得上）、会话收尾（`finish`）。
- **面板**：
  - 节点卡 `data-ask="1"` → 琥珀色描边 + 2.2s 呼吸（`--ease-in-out` 曲线）；
    `prefers-reduced-motion` 下只留静态描边。
  - 卡片下缘「查看会话」在此刻变主色并轻脉冲——它是唯一能进去答话的入口。
  - 节点徽标多一条 `⏳ 等你选择`。
  - 右下角 `#ask-tray`：标题「待处理 N」+ 可折叠（状态存 `localStorage`）；每行「项目 · 节点 /
    等了多久 / 第一句问题 · N 个选项」，最多 5 行、多的显示「还有 N 条」；点行直接 `openInDsh`。
  - 纯函数 `awaitingRuns(runs, projects)` 负责过滤（只留 awaiting 的活跃 run）、按 `sessionId` 去重、
    挂项目/节点标题、按等了多久排序；`paintAskTray()` 只在签名变化（10 秒粒度）时重绘，避免悬停闪烁。
- **边界**：只覆盖面板自己发起的会话（托盘读 runner 的 `runMap`），用户在 DSH 里手开的会话不会出现；
  `stale`（进程已不在）不算等待，继续走原有渲染。
- **验证**：`mock:awaiting` 35 项全绿（过滤/去重/排序/时长文案/清除时机/reduced-motion/接线）；
  Playwright 真浏览器：伪造一条 awaiting 快照 → `data-ask`、按钮主色、托盘行、点击发出
  `rotation-open-session`、reduced-motion 下无 animation，全部通过；`npm run preflight` 全绿。

## 0.17.3 — 手动添加子节点后，新节点立刻出现在树上

- **症状**（2026-11-02，用户报告）：详情卡里点「手动添加子节点」，写盘成功了，但父节点下缘不出新节点；
  点出再点进（整页刷新）之后才看到一个新节点。
- **根因**：手动添加只往 `card.milestone` 的 raw 树里 `push`，没重建派生视图。
  卡片渲染读的是 `cardToProject` 生成的 `p.root`，它的 `children` 还是旧的那一份；
  整页刷新会重新跑 `cardToProject`，所以刷新后才「冒出来」。
- **修复**：新增 `rebuildProject(p)`（`cardToProject` 重建 + 替换 `PROJECTS` 里的同一个项目），
  写盘成功后立刻重建。三条结构写入路径统一走它：详情卡手动添加、节点卡「+ 添加」菜单、开新里程碑
  （后两条原先各写一份手工拼装 / 内联重建，避免继续分叉）。
- **行为**：详情卡仍留在父节点；新节点滚进可视区并闪一下（1.4s），父节点的选中环保留。
- **验证**：真浏览器（Playwright + `node serve.mjs`，仓库副本跑，不写真实 samples）13 项断言全绿：
  新节点立刻出现（整页跳转计数不变）、id 挂在父节点下、位于父节点下缘且在可视区内、带 `is-active`、
  刷新后仍在、`+ 添加` 菜单路径同样立刻出现、无 JS 报错；
  同一脚本回退到旧代码可复现：立刻出现 0 个 → 刷新后 1 个。

## 0.17.2 — 「已闭环 N」chip 可点：展开 / 收起已闭环节点

- **要求**（2026-11-01，用户截图圈出里程碑卡上的「已闭环 5」）：已闭环的子节点要能展开查看。
- **改动**：
  - 「隐藏已闭环」打开时，卡片上提的「已闭环 N」从只读 chip 变成按钮「已闭环 N ▸」；
    点一下展开这一颗的已闭环节点（复用 `foldedClosed`），按钮变「▾ 收起已闭环 N」，再点收回。
  - `visibleRoot` 在隐藏态也认 `foldedClosed`（默认仍不展开，只是允许手动放行）；
    展开后不恢复折叠行（计数仍留在 chip 上，避免两个入口语义打架）。
  - 可点 chip 与只读 chip 同尺寸，只加手形、hover 与展开态配色。
- **验证**：`mock:hide-closed` 34 项全绿（新增「隐藏态手动展开」「chip 是按钮 / aria-expanded / 点击切换」）；
  真浏览器实测：隐藏态 10 个节点 → 点「已闭环 5 ▸」→ 30 个节点、按钮变「▾ 收起已闭环 5」；preflight 全绿。

## 0.17.1 — 修复面板启动白屏（BAD_OUTCOMES 的 TDZ）

- **症状**：0.17.0 的面板打开后只有顶栏、没有泳道（`#matrix` 为空）。
- **根因**：`const BAD_OUTCOMES` 声明在 `capabilityRecordsDone` 之前，但 `let PROJECTS` 的初始化
  （`CARDS.map(cardToProject)` → `autoCloseTree` → `capabilityRecordsDone`）在这条声明**之前**执行，
  于是抛 `ReferenceError: Cannot access 'BAD_OUTCOMES' before initialization`，boot 中断。
- **修复**：把 `BAD_OUTCOMES` 提到顶部常量区（`MODULE_MODE_LABEL` 之后）；`mock:candtip` 增加两条
  静态断言：顶部常量必须声明在 `let PROJECTS` 与 `capabilityRecordsDone` 之前。
- **教训**：单测只覆盖纯函数，渲染链路没有真正跑过 boot；这次用真浏览器 + 页面 error 监听才抓到。

## 0.17.0 — 崩溃可恢复：重接会话 / 换新会话继续 / 失败可原地重跑

- **要求**（2026-11-01，用户截图）：DSH 崩溃或强制重启后，卡片停在
  `执行失败：创建会话失败：session "…" already exists`，任务卡死在这里动不了。
- **根因**：`exec` / `reflect` 复用 `capability.plan.session`；宿主重启后进程内 agent 缓存已空，
  但会话仍落盘在 DSH 里，于是再 `create` 同一个 id 必然抛 `SessionAlreadyExistsError`；
  而失败记录按原设计保持打开 → 能力闭环的「子记录全关」永远不满足，手动「完成」也被 recordOpen 挡住。
- **修复**：
  - `lib/runner.mjs` 新增 `acquireAgent` 四步取会话：进程内缓存 → `ctx.agents.get` →
    `ctx.agents.resume({ resumeSessionId })`（重接已落盘会话）→ `ctx.agents.create`；
    create 撞 `already exists` 时换 `session-<uuid>` 重试（rebound），并记录 `sessionSource`。
  - 换过会话会把新 id 回写 `capability.plan.session` 与 `record.session.id`（`session.rebound_from` 留原 id）。
  - `session.host` 记发起机器；`reconcileOrphans()` 在插件 apply 与 `GET /api/cards` 前（5s 节流）
    只收拾本机发起、且进程内已无 run 的非终态记录：标 stale + `outcome=failed` + 关闭 + 写 proof。
  - 新增 `POST /api/action/retry`（原地重跑，复用同一条 record id、换新会话）与
    `POST /api/action/abandon`（放弃并关闭，`outcome=abandoned`、`proof="放弃：…"`）。
  - `exec.outcome`（success / failed / cancelled / abandoned）进校验；能力闭环自动收口要求在
    无 open 记录之外**不存在失败类记录**——失败必须人工处理（重跑成功或放弃后人工「完成」）。
  - 面板：失败/陈旧记录卡显示 ⚠ 原因 + 「重跑 / 放弃」，记录上标「已重接会话 / 已换新会话」。
- **验证**：`npm run mock:crash`（新增，13 组断言：resume / rebound / 失败保持打开 / 原地重跑 /
  放弃 / 对账只动本机）；`mock:closure` 补「失败记录不自动收口」；`npm run preflight` 全绿。
- **已知取舍**：重接失败换新会话会丢对话上下文（计划全文在卡片里，执行仍能继续）；无人值守时
  失败记录会停在「待处理」，这是「失败必须人工处理」的刻意选择。

## 0.16.3 — 「生成 N 项」挂到节点卡左下角

- **要求**（2026-10-31，用户在截图上指出）：`生成 2 项` 只出现在详情卡动作行，应该在节点卡片的左下角。
- **改动**：
  - 节点卡 footer 的 `lead` 组现在对**里程碑与能力闭环**都挂「生成 N 项」：里程碑跟「确认达成」同组，
    能力闭环没有收敛按钮，它就是左下角那一颗；执行记录没有可补字段，按钮不出现。
  - 详情卡底部动作行保留同一按钮，两处都能点（判据同一个 `genBtnMarkup`，不会分叉）。
- **验证**：`mock:genbtn` 断言节点卡挂载位置（`leadKids = [closeBtn, genBtn]`）；面板实测能力闭环卡
  左下角出现「生成 2 项」，坐标贴卡片左边（10px 内边距）。

## 0.16.2 — 说清「重要度」的方向：5 最该先做；未评分不再编假分数

- **要求**（2026-10-31，用户看图提问）：「这个重要程度是越高越重要，还是越低越重要？」
- **改动**：
  - 面板与文档统一口径：**重要度越大越重要**（5 = 最该先做，1 = 最不重要）；悬浮卡head 改「重要度 4 / 5（越大越先做）」，
    候选池底说明补一句「重要度 5 最高、1 最低，未评分显示 –」。
  - 修掉兜底逻辑的反向：旧池文件缺 `importance` 时原来按 `index+1` 补（第 1 条得 1），
    与「越高越重要」相反；现在保留 0，面板显示「重要度 –」，排在已评分之后。
  - 同时去掉 `onFinish` 里残留的 `.slice(0, 6)`——0.16.1 拆了路由的上限，这一处仍在悄悄截断到 6 条。
  - 「重要性」与「重要度」两个词统一成「重要度」。
- **验证**：`npm run preflight` 全绿；`mock:candtip` 断言悬浮卡写明「越大越先做」、缺失时显示「（未评分）」。

## 0.16.1 — 候选条数改成 1:1，去掉三道数字上限；行首只留「重要度」

- **要求**（2026-10-31，用户看候选池截图提出）：3 条候选配 3 条能力闭环，行首两个数字（名次 + 重要度）
  看不出含义，怀疑候选被裁掉；并且希望候选池不再受数字限制。
- **改动**：
  - 候选生成改成**严格 1:1**：每条主要能力闭环各出 1 条候选，条数完全由能力闭环决定；
    去掉默认 3 条、6 条硬上限、按能力条数二次夹取这三道限制；`/candidates/generate` 不再接受 `count`。
  - 明确禁止同一条能力闭环出多条替代候选（顺序与比较复杂化，用户明确不要）。
  - 候选行去掉名次数字，行首只留一个带标签的徽标「重要度 5」（排序靠位置表达），
    避免「两个数字叠在行首、看着像被裁掉一列」。
- **验证**：`npm run preflight` 全绿（`mock:prompt` 断言 1:1 且忽略 `count`、`mock:candidates` 断言
  count 传入 9 仍按能力条数生成、`mock:candtip` 断言行首不再有 `cand-idx`）；
  面板实测候选池行 = 「重要度 5 + 标题 + 承接条目 + 模块徽标」。

## 0.16.1 — 会话完成即自动刷新，变了的节点打「新」角标

- **要求**（2026-10-31，用户反馈）：点「生成 N 项 / 生成候选 / 生成计划」后会话跑完，面板不刷新；
  必须切到别的插件再切回来（iframe 重挂载）才看到新状态。
- **修复**：
  - 面板每 2s 的 `/api/runs` 轮询升级为**全局终态监听**：任一会话首次进入 `done` / `failed` / `cancelled`
    且宿主已落盘（`settling=false`），立即重拉 `/api/cards` 并重绘。run 身份用 `key|startedAt|sessionId`，
    同一节点连续起会话不会串。
  - 三条各自轮询的动作链路（生成缺失项 / 生成候选 / 生成计划）收敛成 `waitRunSettled`，
    不再各拉一份 `/runs`、不再各自 reload，只有结果提示。
  - 受影响节点打 `data-updated`：`ok` 暖色描边 + 右上角「新」，`fail` 红色 + `!`，**保留到点开**；
    页脚加「已更新 N →」，点一下跳到下一个新内容节点并标已读。
  - 新增 `GET /api/cards/stamp`（只回每张卡 mtime）：空闲每 10s 比对，别处（另一个窗口 / 另一台机器 /
    手改 `rotation.json`）的改动也会自动同步，不打角标；自己写盘后立即对齐基线。
  - 面板在后台只记待刷新，`visibilitychange` / `window.focus` 回前台统一刷；字段编辑器打开时推迟重绘；
    重绘保留滚动位置、折叠状态与当前详情节点。
- **验证**：`npm run preflight` 全绿（新增 `mock:refresh` / `mock:stamp`）；
  本地假宿主实测：点「生成 1 项」→ 约 2.5s 后卡片自动更新 + 「新」角标 + 页脚「已更新 1」，
  点节点后角标消失；外部改 `rotation.json` → 13s 内自动重拉且无角标。

## 0.16.0 — 重要支撑升级成「主要能力闭环 / 能力闭环」，带功能模块归属

- **要求**（2026-10-31，用户指出）：`重要支撑` 说的是「要什么」，但接不住「落在哪个功能模块、
  改造还是新增、跟谁协同」。改成 **主要能力闭环（第一列属性）→ 能力闭环（第二列）**：
  里程碑先划出「要让愿景成立，必须形成哪几段能自己跑通的能力」，候选池挑中后落到第二列，
  每条能力闭环都是一次可独立验证的里程碑落地。
- **破坏性变更**：
  - **kind**：`support` → `capability`；`milestone.supports` → `milestone.capabilities`；
    承接字段 `support` → `capability`。旧卡读入即折叠，`npm run migrate:capabilities --write` 写盘
    （先备份 `<卡片>.capabilities-backup.json`，幂等）。
  - **能力≠功能点**：`capabilities` 条目允许 UI 展示 / UX 动画 / 布局审美 / 内容管线这类非代码能力域，
    不再逼着写「缺哪个模块」。
- **新增字段（能力闭环，只读，候选阶段产出）**：
  - `gap`：缺失影响——缺了这块能力，闭环断在哪、谁受影响；
  - `module`：功能模块或能力域（代码模块名/路径，或「UX 动画」这类能力域）；
  - `module_mode`：`existing`（改造现有）/ `new`（新增）；
  - `collaboration`：协同面——和哪些组件、通过什么接口 / 事件 / 数据协同。
- **prompt**：
  - 里程碑「生成主要能力闭环」：第一性原理问「要让愿景成立，必须形成哪几段能自己跑通、能单独验证的能力」，
    一条一行写成「<能力闭环> → 它让愿景哪一步成立」，不写模块路径与实现手段；
  - 候选生成：每条候选回答 承接条目 / 必要性 / 与闭环的关系 / 缺失影响 / 功能模块 / 改造还是新增 / 协同面，
    先读项目结构再判断 `existing` 还是 `new`；缺 `necessity` / `causal` / `gap` / `module` 的候选丢弃；
  - 能力闭环补全：迁移过来的老节点一次补齐模块信息 + 核心指标 + 实现思路；
  - 计划 / 执行：背景注入模块归属与协同面，计划里的「改哪些文件」要与 `module` 对齐。
- **面板**：第二列改名「能力闭环」；能力闭环卡显示模块徽标（`改造现有 · src/plot` / `新增 · UX 动画层`）；
  详情卡只读六行（承接条目 / 必要性 / 与闭环的关系 / 缺失影响 / 功能模块 / 协同面）+ 可写两项；
  候选行加模块徽标，悬浮卡同步展示这六项。
- **迁移**：`npm run migrate:capabilities`（默认 dry-run；读磁盘原卡，不读归一后的对象）；
  迁移只改名与搬运，新字段留空，交给「生成 N 项」补。
- **验证**：`npm run preflight` 全绿；4 张真卡迁移后 `validate-rotation` 全通过、二次干跑 0 张待迁移；
  面板实测三列 / 模块徽标 / 悬浮卡六项 / 能力闭环详情。

## 0.15.1 — 核心指标从里程碑下移到能力闭环

- **要求**（2026-10-31，用户指出）：里程碑里不该有核心指标，核心指标应该是能力闭环的。
  里程碑只回答「把项目带到哪」和「要什么才成立」（主要能力闭环）；「做到什么程度算撑住」是每条能力闭环自己的事。
- **破坏性变更**：
  - `milestone.metrics` 退役：允许留在 JSON（旧卡、旧快照原样保留），校验器只警告，
    面板不显示、不校验、不进 prompt。
  - 里程碑「生成 N 项」只剩 `vision` + `capabilities`；补全 prompt 不再产出指标（`FILLABLE_BY_KIND`、
    `GEN_FIELDS_CLIENT`、`EDIT_FIELDS` 三处同步）。
  - 里程碑卡片的「核心指标 N 项」chip、详情卡「核心指标」可编辑行移除；`hasInfo` 判据同步。
- **不变**：`capability.metric`（能力闭环核心指标）语义与位置不变——仍是「这条支撑做到什么程度算撑住里程碑」，
  仍是「生成计划」的前置条件之一（`409 FILL_REQUIRED`）。
- **迁移**：不做数据迁移。旧卡里的 `milestone.metrics` 留在原处作为历史文本，需要时人工搬到某条能力闭环的
  `metric` 里；`migrate:capabilities` 的输出也会提示这一点。
- **验证**：`npm run preflight` 全绿（`mock:prompt` / `mock:genbtn` / `mock:list-fields` 收紧到新字段表）；
  面板实测里程碑详情只剩「主要能力闭环」，能力闭环仍显示核心指标 + 实现思路。

## 0.15.0 — 目标 / 构思两列合并成「能力闭环」，闭环改成愿景驱动

- **要求**（2026-10-31，用户拍板）：闭环太冗长——里程碑 → 目标 → 构思 → 执行四层，每层都要单独补字段、
  单独确认，真正干活的只有最后一列。改成 **项目愿景 → 里程碑愿景 → 核心指标 → 主要能力闭环 → 能力闭环
  （核心指标 + 实现思路）→ 计划 / 执行 / 反馈**：里程碑只说「把项目带到哪」，主要能力闭环从第一性原理回答
  「要什么才能让愿景成立」，能力闭环承接一条支撑、自己带核心指标与实现思路，然后直接开计划与执行。
- **破坏性变更**：
  - **kind 阶梯**：`milestone → goal → idea → exec` 四层收敛为 `milestone → capability → exec` 三层；
    `goal` / `idea` 两种 kind 退役，旧卡读入即折叠成 `capability`（`lib/core.mjs` 的 `normalizeLegacyCard`：
    `goal.blocker → capability.capability`，`idea.approach/plan` 空时继承，`idea.children` 上提为能力闭环子节点）。
  - **`milestone.blockers` → `milestone.capabilities`**（阻碍项 → 主要能力闭环）：语义从「现在还差什么」改成
    「要什么才能让愿景成立」，3–5 条、按重要性排序、一条一行；读入即改名，校验器只给警告、不阻断保存。
  - **字段退役**：`scenario` / `constraints` / `acceptance` 不再使用——允许留在 JSON，只警告、
    不显示、不校验、不进 prompt；业务语义改用里程碑核心指标 + 能力闭环 `metric` / `approach` 表达。
    `milestone.acceptance`（更早退役）同样只留警告。
  - **面板三列**：里程碑 / 能力闭环 / 执行验证反馈；里程碑「确认达成」闸门改为「至少 1 个能力闭环子节点 +
    子项全部闭环」，不再看 `capabilities` 是否非空；删除阻碍项闸门（`blockerGate`）。
- **新增**：
  - 候选池只剩「里程碑 → 能力闭环」一种：候选带 `{ title, capability, necessity, causal, importance(1–5), evidence }`，
    host 解析后按 importance 降序稳定排序落盘；无 `capabilities` 时返回 `409 CAPABILITIES_REQUIRED`，
    缺 `necessity` / `causal` 的候选丢弃。
  - 候选行**悬浮详情卡**：展示承接能力闭环 / 必要性 / 因果 / 证据 / 重要性；滚动与窗口缩放时收起。
  - 采纳只写**只读三件套**（`capability` / `necessity` / `causal`），核心指标与实现思路留空，
    用「生成 2 项」补（缺项 > 0 时按钮高亮）。
  - 里程碑「AI 拆出主要能力闭环」：输出 `{"capabilities":[...]}`，预览勾选后写入 `milestone.capabilities`。
  - 能力闭环「生成计划」前置核心指标 + 实现思路（`409 FILL_REQUIRED`），「执行计划」前置计划
    （`409 PLAN_MISSING`）；执行完自动反馈提炼写 `milestone.lessons`。
  - `npm run migrate:capabilities`：默认 dry-run；`--write` 先备份 `<卡片>.capabilities-backup.json` 再原子写回，
    幂等，逐卡报告不中断。
- **配套实现**：`lib/core.mjs`（字段 / 不变量 / 旧卡折叠）、`lib/prompt.mjs`（候选 / 补全 / 拆解 / 计划四份契约）、
  `lib/index.js`（候选池与动作链路）、`web/index.html`（三列 + 悬浮卡）、`samples/` 与 `templates/`、mock 套件。
- **验证方式**：
  - `npm run preflight`（新增 `mock:candidates` / `mock:candtip`，`mock:prompt` / `mock:genbtn` / `mock:closure`
    收紧到新契约）；
  - `npm run migrate:capabilities` 干跑看每张卡的迁移计划，`--write` 后用 `node validate-rotation.mjs <卡片>` 复查；
  - 面板实测：三列布局、候选行悬浮卡、采纳后「生成 2 项」补齐、里程碑闸门、生成计划 → 执行计划 → 反馈提炼。
- **文档**：`rotation-card-spec.md`、`docs/prompts.md`、`docs/architecture.md`、`docs/execution-records.md`
  与两个 README 改成能力闭环口径。

## 0.14.6 — 列表字段改 JSON 数组，阻碍项不再揉成一块

- **问题**（2026-10-30，用户截图）：补全阻碍项后 5 条挤在编辑器的一个条目里。根因不是模型乱写——
  它按「一条一行」写了 `○` 前缀 + 单换行；是 `parseItems()` 只认 `1) A. 一、 -` 这类标记，
  认不出 `○` 就退回 plain 模式（只按**空行**切），5 条变 1 块。同一时刻卡片 chips 按行数仍显示
  「阻碍 5 条」，两边口径打架。
- **澄清结论（用户拍板）**：生成端列表字段改 **JSON 数组**契约；解析端**扩充符号白名单**；
  范围＝所有列表字段（阻碍项 / 核心指标 / 验收 / 约束 / 场景）；**不改存量**，打开编辑器即拆。
- **改动**：
  - `lib/prompt.mjs`：补全输出契约按字段分型——列表字段 `{"blockers": ["…", "…"]}`，
    字符串字段保持 `{"vision": "..."}`；约束块写明「一条一个元素、元素内不换行、行首不要加 ○ · • 符号」。
  - `lib/core.mjs`：新增 `LIST_FIELDS` 与 `normalizeListValue()`——数组/旧字符串统一成
    「一条一行、每行 `N)`」，剥掉 `1) A. 一、 ● ○ ①` 前缀再重编号；`1.5 倍`、`89 份…` 这类开头不误剥。
  - `lib/index.js`：`applyFillResult` 对列表字段走 `normalizeListValue`（旧字符串结果同样兜底）。
  - `web/index.html`：`ITEM_RE` 扩到 `[-•*○◯·∙▪◦]` 与 `[①-⑳]`；`parseItems` 取 content 分组跟着改；
    `countItems` 同步认这些符号（验收 chips 计数不再漏）。
  - `scripts/list-fields-mock.mjs` 新增 25 条断言（归一 / 混用标记 / 小数保护 / 符号解析 / round-trip /
    接线），接进 `preflight`；`prompt-mock` 的补全契约断言改为数组。
  - 文档：`docs/prompts.md` 规则 11 + 字段表；`docs/prompt-audit/templates.md` §8.4；`rotation-card-spec.md` 补口径。
- **验证**：`mock:list-fields` 25/25；`mock:prompt` 全绿；`preflight` 全绿；假 ctx 实测 `POST /api/fill`
  （模型返回数组）落盘为 `1)…\n2)…`；浏览器打开历史融合的阻碍项编辑器已拆成多条。

## 0.14.5 — 显示风格加「隐藏已闭环」

- **需求**（2026-10-30，用户截图）：已闭环节点只能靠「▸ 已闭环 N」折叠行收起来，
  展开后三个已闭环目标占掉大半画布；想在显示风格里直接加一个「隐藏已闭环」。
- **澄清结论（用户拍板）**：层级＝目标 / 构思（已达成里程碑仍留主管）；折叠行一并隐掉、
  数量**上提到卡片 chips**；控件＝与「紧凑」并列的 chip；**localStorage 记住**状态。
- **改动**：
  - `web/index.html`：工具栏「显示风格」区新增 `#hide-closed` chip；
    `visibleRoot()` 按 `state.hideClosed` 分叉——整颗不渲染、`hiddenClosed` 归零
    （折叠行不再出现），新增 `revealedClosed` 让「跳转过去的那一颗」临时放行；
    `cardChips()` 把被藏掉的数量补成一条「已闭环 N」；
    关闭动作的 toast 在隐藏态改口径（不再说「点 chip 可展开」）；
    新增 `rotation.display` 偏好（`{ density, hideClosed }`），紧凑开关一并持久化。
  - `scripts/hide-closed-mock.mjs` 新增 27 条断言（折叠默认 / 展开 / 隐藏态 / chips 上提 /
    已达成里程碑留主管 / 执行记录不折叠 / 跳转放行 / 源码与持久化落点），接进 `preflight`。
  - `rotation-card-spec.md` + `README.md` / `README.zh-CN.md` 补显示风格口径。
- **验证**：`npm run mock:hide-closed` 27/27；`npm run preflight` 全绿；浏览器实测：
  打开开关后 3 张已闭环目标消失、折叠行消失、里程碑 chips 出现「已闭环 3」，
  刷新后开关状态保留；关掉开关折叠行回来，展开后 3 张卡可见，再打开又全部隐藏。

## 0.14.4 — 「生成 N 项」挪到卡片下缘，缺项即高亮

- **需求**（2026-10-30，用户截图）：补齐缺失项的按钮只挂在**详情卡标题行右侧**，节点卡片上根本看不见；
  刚生成的目标在卡片上只有「生成候选」，没人知道还得先补验收 / 场景。要求：按钮抽到节点卡下缘、
  显示在确认闭环右侧，且节点刚生成时高亮。
- **澄清结论（用户拍板）**：高亮判据＝**缺项 > 0**（「刚生成」的节点天然字段全空，不引入 `created_at`）；
  主次＝生成项**描边强调**、「生成候选」保持橙色主色；详情卡同按钮**移到底部动作行**紧跟「确认收敛」；
  无缺项时**灰显「无缺项」**。
- **改动**：
  - `web/index.html`：新增 `genStateOf()` / `genBtnMarkup()`，与 `generateMissing` 共用
    `GEN_FIELDS_CLIENT`，文案 / 高亮 / 缺省态只在这一处派生；节点卡 footer 的 lead 组变成
    `[确认收敛/达成][生成 N 项]`（`leadKids`），详情卡标题行移除该按钮、底部动作行紧跟收敛按钮；
    新增 `.genbtn.is-hot` 描边高亮样式（不是实底橙，避免和主按钮抢焦点）。
  - `scripts/genbtn-mock.mjs` 新增 21 条断言（缺项文案 / 高亮 / 灰态 / 占位标题 / 无字段节点 /
    源码落点 / CSS），接进 `npm run preflight`。
  - `rotation-card-spec.md` 补 footer 按钮口径。
- **验证**：`npm run mock:genbtn` 21/21；`npm run preflight` 全绿；浏览器实测（面板 59291）：
  目标卡 footer 显示「确认收敛 | 生成 2 项（高亮）| … | 生成候选」，里程碑补完显示灰「无缺项」，
  详情卡标题行不再有按钮、底部动作行紧跟确认收敛。

## 0.14.3 — 里程碑候选池改成「阻碍驱动」

- **需求**（2026-10-30，用户反馈）：自动生成的目标离里程碑太远、偏抽象，目标应该用来解决
  实际阻塞点。根因：`composeCandidatePrompt` 的里程碑分支只把阻碍项塞进「背景」一行，
  任务块却要求「每条落在不同的差异轴：机制 / 数据流 / 复用资产 / 验证方式 / 范围边界」——
  模型按覆盖度被奖励，目标自然长成与阻碍无关的功能块。
- **澄清结论（用户拍板）**：只动里程碑候选池这一条 prompt；阻碍项为空时拒绝生成；
  每条候选带 `blocker` + `evidence`，验收写「阻碍消除后可观察的判据」；
  条数取 `min(count, 阻碍条数)`，每条认领不同阻碍。
- **改动**：
  - `lib/prompt.mjs` `composeCandidatePrompt`：里程碑 → 目标分支改为阻碍驱动。
    阻碍项一条一行注入（去掉原文自带的 `1)` 编号，避免叠成「1) 1)」），
    任务块要求每条候选认领一条不同阻碍、先复现阻碍现状给证据、验收＝阻碍消除判据；
    输出契约 `[{blocker,evidence,title,acceptance}]`；条数 `want = min(count, 阻碍条数)`；
    阻碍项为空抛 `BLOCKERS_REQUIRED`。目标 → 构思分支保持原样（差异轴 + strength）。
  - `lib/index.js`：`POST /api/candidates/generate` 对「里程碑无阻碍项」直接 409
    `BLOCKERS_REQUIRED`，不再让模型按愿景缺口编目标；候选落库保留 `blocker` / `evidence`。
  - `web/index.html` 候选池行显示「阻碍 / 证据」，采纳前就能看出这条候选在消除哪条阻碍。
  - `scripts/prompt-mock.mjs` 新增 11 条断言（逐条注入 / 去掉差异轴 / 条数受阻碍约束 /
    证据契约 / 消除判据 / 照抄短名 / 不叠编号 / 无阻碍拒绝 / lint）。
- **验证**：`npm run mock:prompt` 全绿；`npm run preflight` 全绿。
- **遗留**：采纳候选落盘时还没写 `goal.blocker`（目标卡「对应阻碍」仍是空的），
  等这批候选的实际观感确认后再做。

## 0.14.2 — 没衍生过子节点就不能「确认收敛」

- **问题**（2026-10-30，用户截图）：目标卡片上一张「从没拆出过构思」的卡也能点「确认收敛」，
  而且按钮和「生成候选 / 候选池」挤在右侧同一组里，收口动作和继续生成的动作看起来是一类。
  根因：`canClose` 只看**可见**子节点，而 `visibleRoot` 默认把已闭环子节点折叠掉，
  「从没生过子节点」和「子节点全关完被折叠」在卡片上长得一模一样。
- **澄清结论（用户拍板）**：位置＝贴卡片 footer 左端；范围＝只动目标 / 里程碑两种容器卡；
  灰态阈值＝只在「从未有过工作子节点」时灰（子节点全关完仍可点）；详情卡同步。
- **改动**：
  - `web/index.html` 新增 `convergeGate(n)`：返回 `ready / locked / no-kids / hidden`，
    判据取原节点 `n.src`（与 `deriveState` / `progressOf` 同源），折叠克隆不会误判。
    没有工作子节点 → `no-kids`；里程碑阻碍项非空 → `locked`；子节点没关完 → `hidden`（不显示，保持原行为）。
  - 新增 `convergeBtnMarkup()`，节点卡与详情卡共用同一出口；灰态用 `aria-disabled` + `is-locked`，
    点一下只弹 toast 说清原因（「还没有构思子节点…想结束它，进详情页点『删除节点』」），不发关闭请求。
  - 卡片 footer 拆成「左端 `.lead`（收敛 / 达成）+ 进度条 / 右侧动作组（生成候选 / 候选池 / 查看会话）」；
    叶子与构思的「完成」按钮位置不动。
  - 里程碑根节点没有目标子节点时也置灰：它的文案指向「先加目标或从项目列表移除」，因为里程碑不能删。
  - `scripts/closure-mock.mjs` 接入 `convergeGate`，新增 10 条断言（无子节点置灰 / 全关闭可点 /
    未关完不显示 / 折叠克隆不误灰 / 阻碍项灰 / 叶子不进门 / 已关闭不显示）。
- **验证**：`npm run mock:closure` 全绿；`npm run preflight` 全绿；
  面板实测三态（无子节点＝灰 + toast、全关闭＝左端可点、未关完＝无按钮）。

## 0.14.1 — 子节点在跑时，父节点不再显示「可开工」

- **问题**（2026-10-30，用户截图）：里程碑的三个目标都在跑，里程碑自己却还挂着「可开工」，
  同一屏里「可开工」和「子集运行中」自相矛盾，读起来是干扰。
- **改动**：`web/index.html` 的 `idleModelOf()` 增加自底向上的 `subBusy` 统计——
  子树里任一节点在跑时，祖先记 `descendant-running`，不进空闲集合；子节点跑完后自动恢复可开工。
  只改判定，不动高亮样式、页脚排序与并发降级逻辑。
- **验证**：`npm run mock:idle` 35/35（新增 7 条：父节点抑制、祖父节点抑制、
  兄弟仍可开工、子节点跑完恢复）；`npm run preflight` 全绿；
  面板实测：目标在跑时里程碑无「可开工」，同项目另外两条目标仍然亮。

## 0.14.0 — 空闲分支（可开工）高亮 + 页脚一键跳转

- **需求**（2026-10-30）：多项目并行时泳道看起来没有差异，用户分不清「哪些并行分支现在能接活」
  和「哪些已经在跑」。要按已有的并行规范（上游节点在跑时，下游起不了会话）反推出「空闲分支」
  并高亮；当前只有一条分支且在跑时完全不高亮，只有一条分支且空闲时做适度突出。
  澄清结论（用户拍板）：分支粒度＝所有可开工节点（里程碑 / 目标 / 构思，执行记录不算）；
  单条 / 多条**按项目内部数**；跳转复用页脚「建议下一个轮转」。
- **改动**：
  - 面板 `web/index.html`：新增 `idleModelOf(project, isBusy, isBlocked)` 纯函数，把节点分成
    `running / frozen / blocked / idle` 四态，项目内 ≤1 条分支只给 `modest`、≥2 条且有空闲才 `strong`。
    不新增字段、不改 schema，全部由 `runMap` 派生；`staticRun` 已把跨机器残留的 running 降级成
    `stale`，旧快照不会被算成「忙」。
  - 三层落点：卡片（`data-idle` +「可开工」文字标签 + 侧条 / 描边环）、泳道头（`lane-live`
    一行「运行中 N · 可开工 N」+ 左侧内嵌条）、页脚（`#next-jump` 按钮，点一下展开并滚到那条分支、
    闪 1.4s，多条空闲循环切换）。
  - 实时性：`paintIdle()` 挂在 `paintRunBadges()` 末尾，run 轮询（2s）只改属性不重渲染整页；
    状态从忙变闲时闪一次 700ms（`prefers-reduced-motion` 下关闭）。
  - 并发已满（`RUN_CFG.maxConcurrent`）时强高亮降为弱强调，泳道头与页脚写明「并发已满」；
    宿主没连上（`RUN_CFG === null`）时不亮，页脚退回原来的项目级建议。
  - 新增色 token `--ready`（暗色 `#2fd4b2`、浅色 `#0a7a62`），
    与 brand（运行中）/ green（已达成）/ amber（待确认）/ red（阻断）区分。
  - 新 `scripts/idle-branch-mock.mjs`（28 条断言：单条 / 多条、祖先在跑、已关闭、执行记录、
    未处置问题、全关闭、两项目独立判定、源码结构）并接进 `npm run preflight`。
- **验证**：`npm run mock:idle` 28/28；`npm run preflight` 全绿；面板浏览器实测六种状态
  （全空闲 / 一个在跑 / 单分支在跑 / 单分支空闲 / 泳道折叠 / 浅色主题）。

## 0.13.3 — 全部项目服务：一键拉起 / 一键关闭 + 端口冲突预检

> 版本号顺延：这条原记为 0.13.0（远端线），与本地 0.13.x 线（项目愿景 / 里程碑愿景 / 核心指标）合并后取 0.13.3。

- **需求**（2026-10-30）：面板只能逐个服务点「一键拉起 / 停止」，要两个跨项目的批量按钮来操作
  所有项目配置的端口；拉起前必须检测所有服务的端口冲突，有冲突则无法一键拉起。
  澄清结论（用户拍板）：冲突只看 `rotation.json` 配置里同一端口被多个服务占用（不探测系统实际
  占用）；已在线的服务跳过、继续拉其余；关闭按端口杀监听进程（含终端里手动起的）；
  没有当前平台启动命令的服务跳过并提示。
- **改动**：
  - host `lib/services.mjs`：`portOf`（url → 端口，http 80 / https 443）、`findPortConflicts`、
    `isLocalServiceHost` / `splitStopTargets`（只把本机回环端口当关闭目标）；可注入的命令执行器与
    pid 解析（PowerShell / netstat / lsof / ss）；`createPortKiller`（Windows `taskkill /F /T`，
    mac/linux 先 SIGTERM 再 SIGKILL）；`createServiceRunner` 暴露 `killPort` / `pidsOnPort`。
  - host `lib/index.js` 三条批量路由：`GET /api/services/all`（`?probe=0` 静态枚举、省掉逐个探活）、
    `POST /api/services/start-all`（冲突 409 且一个都不拉，在线 / 缺命令进 skipped）、
    `POST /api/services/stop-all`（按端口并行关闭，单端口失败只记录；远程地址进 skipped）。
  - 面板 `web/index.html`：工具栏加「拉起全部服务」「关闭全部服务」，冲突与结果用只读弹窗摊开，
    关闭前先列端口清单确认；请求中按钮锁住并显示阶段；只读弹窗只留「知道了」。
    连到还没加载批量接口的旧宿主时（404 / 501）直接提示「重启 DSH」，不给含糊的失败提示。
  - 新 `scripts/services-batch-mock.mjs`（73 条断言：端口解析、冲突口径、probe=0、缺命令跳过、
    五类 pid 解析器、win32/mac/linux 杀进程策略、不杀宿主自身、远程地址不参与）并接进
    `npm run preflight`；README 中英文与 `docs/architecture.md` 同步。
- **验证**：`npm run preflight` 全绿；`npm run mock:services-batch` 73/73、`npm run mock:services`
  27/27 无回归；真实 Windows 集成——临时项目 + 3 个 node 监听，一键拉起后三个端口 LISTENING，
  二次拉起全部 skipped，一键关闭后端口无监听且 `killed` 带 pid；面板浏览器实测：拉起结果弹窗、
  端口冲突 409 弹窗（列出 :41210 的两个占用方）、关闭确认弹窗与端口释放。版本 0.13.0

## 0.13.2 — 条目字段可添加 / 删除条目

- **需求**（2026-10-30）：去掉拖拽后，条目字段（核心指标 / 阻碍项 / 验收 / 场景）没法新增第 2 条——
  条目数只取决于打开时那几行，核心指标「2–5 条」根本写不出来。
- **改动**（`web/index.html`，只补交互不引回拖拽）：条目列表下方加「＋ 添加一条」（加空块并聚焦），
  每块行尾加 `×` 删除（hover / 聚焦才显形，删到空时自动留一个空块）；两条按钮都走 `renderItems` 重排，序号自动重编。
- **验证**：浏览器实测 3 条 → 添加成 4 条 → 删掉第 2 条 → 保存后序列化为 `1) 2) 3)`（序号重排正确）；
  `npm run preflight` 全绿。版本 0.13.2

## 0.13.1 — 愿景字段改单文本框，条目编辑器去掉拖拽

- **需求**（2026-10-30）：里程碑愿景 / 项目愿景是叙事文本，不该被拆成一个个条目块；其它带条目的字段也不用拖拽排序。
  「不需要分条目的字段直接留一个文本框；带条目的输入框取消来回拖拽，只保留较好的渲染效果。」
- **改动**（`web/index.html`）：
  - `openFieldEditor` 增加**段落模式**（`opts.text`）：整段一个文本框、不拆条目、保留换行；里程碑愿景与项目信息弹窗的
    项目愿景都走这个模式（此前愿景被 `parseItems` 拆成条目块，空行还会变成多个空块）；
  - 条目模式去掉 `dragstart/dragover/drop` 与 `⠿` 手柄（顺带修掉一个真 bug：`renderItems` 引用的 `dragFrom`
    声明在 Promise 作用域里，拖拽其实一直不生效），保留彩色条目块 + 静态序号 + 焦点高亮；
  - 清理对应的拖拽样式（`[data-drag]` / `[data-over]` / `cursor:grab`），序号列由 86px 收窄到 40px。
- **验证**：浏览器实测 —— 里程碑愿景 / 项目愿景改完保存，换行原样保留；核心指标条目改完保存，重新序列化成 `1) 2) 3)`；
  `npm run preflight` 全绿。版本 0.13.1

## 0.13.0 — 项目愿景 + 里程碑愿景 + 核心指标（里程碑验收下线）

- **需求**（2026-10-30）：重新梳理「项目 / 里程碑」两层信息 —— ① 项目层加一个**项目愿景**（放在项目菜单的「项目信息」里）；
  ② 里程碑的「愿景」改称**里程碑愿景**，避免和项目愿景混；③ 里程碑卡片去掉「验收」模块，换成**核心指标**：
  根据里程碑与里程碑愿景梳理出 2–5 个最能体现达成效果、支撑愿景的指标，强调「支撑愿景」而不是「验收参数」；
  ④ 同步改核心指标的**产出 prompt**。
- **数据模型**：
  - 新增 `project.vision`（项目愿景，≤1000 字，字符串可选）；
  - 新增 `milestone.metrics`（核心指标，字符串，一行一条，2–5 条，≤300 字）；
  - `milestone.acceptance` **退役**：面板不显示、校验不要求、prompt 不注入；旧卡文本保留在 JSON 里作遗留，
    **不迁移**（新里程碑的核心指标从空开始，点「生成」按里程碑愿景重写）。`goal.acceptance` / `exec.verify` 不变。
  - 里程碑愿景键名仍是 `milestone.vision`，只改显示名叫「里程碑愿景」。
- **校验**（`lib/core.mjs`）：`acceptance` 必填只卡 `goal`（原来深度 ≤2 把里程碑也卡住）；`metrics` 只挂里程碑、
  超 300 字给警告；`project.vision` 必须是字符串，超 1000 字给警告；上下文键增 `milestone.metrics`。
- **Prompt**（`lib/prompt.mjs`）：
  - 里程碑「生成」= 里程碑愿景 → 阻碍项 → **核心指标**；核心指标要求「从里程碑标题与里程碑愿景反推、对齐项目愿景、
    2–5 条按支撑强度排序、只写结果状态、不写测试命令 / 用例名 / 验收步骤」；里程碑验收要求整段删除；
  - 里程碑补全的「背景」新增 `- 项目愿景：…`（只进里程碑，其它节点不注入，避免稀释当下任务）；
  - 拆目标用「里程碑愿景 + 核心指标」替代原来的「达成判据」；候选 / 计划 / 拆构思的愿景标签统一改「里程碑愿景」；
  - 上下文键 `milestone.acceptance` 保留但只当 `milestone.metrics` 的别名渲染（旧 `prompt_context.fields` 不报未知字段，
    也不再输出幽灵「达成判据」）。
- **面板**（`web/index.html`）：里程碑详情卡字段 = 里程碑愿景 / 阻碍项 / 核心指标（「验收」行消失，目标仍有验收）；
  车道卡摘要改「里程碑愿景：…」，chips 增「核心指标 N 项」；项目 ⋯ 菜单首项新增「项目信息」——
  弹窗显示 项目名 / 工作区 / 卡片 / 更新 / 当前里程碑 + **项目愿景**，点开即是编号条目编辑器（≤1000 字），保存写回
  `project.vision`；新里程碑模板 `metrics: (待补) 核心指标`；历史快照补 `vision` / `metrics` 字段。
- **样例与模板**：6 张样例卡补 `project.vision`、里程碑 `acceptance` 换成 3 条 `metrics`，目标验收保留；
  `templates/card.rotation.json` 同步；`web/cards.js` 重新生成。
- **测试**：`prompt-mock` 里程碑补全改用 `metrics` 字段，新增「核心指标 2–5 条 / 不写验收命令 / 从愿景反推 /
  项目愿景注入 / 不再产出验收」「上下文注入里程碑愿景与核心指标、旧 acceptance 不再输出达成判据」等断言（1043 条全绿）。
- 验证：`npm run preflight` 全绿；浏览器实测里程碑详情卡字段顺序、项目信息弹窗编辑并落盘 `project.vision`、
  核心指标编辑落盘 `milestone.metrics`；`npm run validate:samples` 6/6 通过。版本 0.13.0

## 0.12.2 — README 标准化 + MIT 许可

- **需求**（2026-10-30）：README 488 行、两个 H1，正文其实是开发日志，缺首屏定位、安装步骤与 License；
  要求按流行 DSH 插件（modsearch / modlens / dsh-market / dsh-TUI / dsh-context）的骨架重排，
  许可证定为 **MIT**。
- **改动**：
  - `README.md` 改成英文标准结构：banner → 一句话定位 → 语言切换 → badges → Why → Features →
    See it work → Installation → Usage → Data model → HTTP API → Configuration → Security →
    Known limitations → Development → Documentation 索引 → Contributing → License；
  - 新增 `README.zh-CN.md` 中文对照，两版顶部互链、章节一一对应；
  - 旧 README 全文归档到 `docs/devlog.md`（顶部加归档说明、标注已过期项，图片链接改指 `../assets/`），信息不丢；
  - 新增 `LICENSE`（MIT，© 2026 jrri）；`package.json` 补 `license` / `author` / `repository` /
    `homepage` / `bugs` / `keywords`（含 `dsh-plugin`），`files` 加 `assets`，版本 0.12.2；
  - 9 张 `preview-*.png` 从仓库根目录移到 `assets/`，并补现版 UI 截图（`hero` / `detail` /
    `prompt-structure`），README 首屏与「看效果」统一引用；
  - `INSTALL.md` 里指向 README「入口结论」的链接改指 `docs/devlog.md`。
- **验证**：本机 `npm run preflight` 红在 `mock:registry`（7 项）——已在 HEAD 的干净 worktree 复现，
  与本次改动无关：本机 `~/.dsh/rotation/registry.json` 有一条 `english-shadow`，mock 的临时
  `ROTATION_HOME` 没把它隔离掉。文档改动按 AGENTS.md 走人工核对（章节对应、链接、图片路径）。版本 0.12.2

## 0.12.1 — 愿景上限放宽到 1000 字


- **需求**（2026-10-30）：愿景是宏大叙事，300 字（0.12.0 里放宽到 500 字）仍然不够写清「变成什么样」，
  上限改为 **1000 字**；其余长字段仍是 300 字。
- **改动**：
  - `lib/core.mjs` 的 `VISION_MAX` 500 → 1000（>1000 才给警告）；
  - host `capText` 与补全 prompt 的字段上限表 `FIELD_MAX_BY_FIELD.vision` 同步 1000；
  - 面板字段编辑器的字数上限按字段取（愿景 1000，其余 300），计数条显示当前上限；
  - 拆目标 prompt 只注入愿景前 300 字（标「全文见卡片」），避免 1000 字愿景把 prompt 撑爆；
    计划 / 候选 / 上下文注入仍按 200 / 160 字裁剪，全文留在卡片里。
- **测试**：`prompt-mock` 断言改「愿景 ≤1000 字」，新增「拆目标愿景超长时裁剪并标全文见卡片」。
- 验证：`npm run preflight` 全绿；`composeSplitPrompt` 注入 800 字愿景时仍 <1600 字且 lint 零警告。版本 0.12.1

## 0.12.0 — 闭环改「里程碑」：愿景第一，场景流程下沉目标

- **需求**（2026-10-30）：闭环这个叫法不够宏大、也容易混；里程碑里除了阻碍点更重要的是**愿景描述**。
  要求：闭环列改「里程碑」、新增愿景字段放在靠前位置、原本的落地场景流程挪到目标里；
  AI 先基于愿景排查阻碍项，再据阻碍项拆目标——第一层抽象抬高了，后面拆出来的工作才不被限制在功能点上。
- **数据改名（破坏性，带迁移）**：根字段 `loop` → `milestone`、`kind: "loop"` → `"milestone"`、
  `closed_loops` → `closed_milestones`（含快照 `kind`）、`prompt_context` 的 `loop.*` → `milestone.*`。
  **id 永不复用，不重命名**（新项目根 id 用 `-milestone` 后缀，旧 id 保持原样）。
- **愿景取代意图**：`milestone.intent` → `milestone.vision`（旧文本原样迁移当草稿），
  口径改为 3–6 句宏大叙事、≤1000 字（字段级上限，其余字段仍 300 字），不写功能清单与手段；
  面板卡片摘要显示愿景首句、详情卡第一行是愿景。
- **场景流程下沉目标**：`milestone.scenario` → `goal.scenario`，旧的**不复制**——旧文本描述「整个项目走一遍」，
  落到单个目标会错位；迁移脚本把它写进 `<卡片>.milestone-backup.json` 后删除，由目标详情「生成」按目标 + 对应阻碍重写。
  目标卡片新增「场景 N 步」chip，里程碑卡片改为「阻碍 N 条」chip。
- **阻碍项依据愿景**：`composeFillPrompt` 拆成两套口径——里程碑补愿景/阻碍项/达成判据（阻碍项回答「离愿景还差哪一步、
  缺什么才能跑通」，带「证据要求」块），目标补场景流程/约束/验收。阻碍项非空仍硬拦「确认达成」（三处按钮 + 兜底）。
- **状态词分两套**：里程碑「待确认达成 / 已达成 / 确认达成」，目标与构思保持「待确认收敛 / 已闭环 / 确认收敛」；
  KPI 与筛选改中性「已关闭 / 未关闭」；历史弹窗、项目菜单、泳道头文案同步（里程碑历史 / 开新里程碑 / 重开里程碑）。
- **Prompt 链路**：愿景 →（AI 对照项目现状）阻碍项 → 拆目标（依据愿景 + 阻碍项，**不再有场景块**，每条目标对应一条阻碍、
  写 `goal.blocker`）→ 目标「生成」落地场景流程 → 目标验收。计划 / 候选 / 拆构思的场景来源从里程碑改为**所属目标**；
  上下文 keys 增 `milestone.vision` / `milestone.blockers` / `goal.scenario`，旧 `loop.*` 键仍被识别。
- **兼容与迁移**：`lib/core.mjs` 新增 `normalizeLegacyCard`（读卡即改名，写盘落新结构）——
  未迁移的旧卡也能正常打开；`npm run migrate:milestone`（默认干跑，`--write` 才写）负责备份旧场景、清旧字段，
  幂等跳过已迁移卡。3 张真卡已迁移并备份；`goal.constraints`（约束，目标级）保持不动。
- **面板**：列头「里程碑 / MILESTONE」、页面标题与副标题、`KIND`/`FIELD_LABEL`/`EDIT_FIELDS`/`GEN_FIELDS`/`INFO_FIELDS`
  全部换名；里程碑详情卡「愿景 → 阻碍项 → 验收」，目标详情卡「落地场景流程 → 对应阻碍（只读）→ 约束 → 验收」；
  闭环历史快照保留 `vision`/`blockers`/`scenario`/`blocker`。
- **测试**：`closure-mock` 增 12 项（两套状态词 / 按钮文案 / `normalizeLegacyCard` 六例 / 闸门边界）；
  `prompt-mock` 断言按新链路重写（里程碑补全的愿景与 1000 字上限、阻碍项基于愿景、目标补全场景流程、拆目标无场景块）；
  session / action / idea-lock / registry mock 的 `loop` 引用全部改 `milestone`。
- 验证：`npm run preflight` 全绿；`node scripts/migrate-milestone.mjs` 干跑 + `--write` 在 3 张真卡核对
  （愿景=原 intent、场景进备份、目标场景为空、`closed_milestones` 改名）；dev-host 浏览器核对列头、
  里程碑详情字段顺序、目标「场景 N 步」与「对应阻碍」、里程碑「确认达成」被阻碍项拦住、目标仍「确认收敛」；版本 0.12.0

## 0.11.1 — 闭环「约束」改为「阻碍项」：有阻碍不能确认收敛

- **需求**（2026-10-29 english-shadow）：闭环卡片上的「约束」发挥效用不大——它记的是边界与前提，
  读完不知道「现在差什么才能闭环」。要求改成**阻碍项**：按项目现状梳理「实现这个闭环的主要阻碍、
  哪些模块/功能缺失」，并让「AI 拆目标」按阻碍项拆；对应 prompt 同步调整。
- **字段**：闭环 `constraints` → **`blockers`**（标签「阻碍项」），3–5 条、一条一行，
  每条「缺什么 → 挡在场景流程第几步 → 涉及模块/文件」，总 ≤300 字（沿用 `FIELD_MAX`，不动 schema 版本）。
  迁移脚本把旧约束文本原样追加进 `<卡片>.blockers-backup.json` 后删掉旧字段，卡片里阻碍项留空，
  由「生成」按新 prompt 重产出（`npm run migrate:blockers`，默认干跑）。
  目标上的 `constraints`（约束）保留不动——它管的是选题材的边界，不是阻碍。
- **收敛闸门**：闭环阻碍项非空时「确认收敛」置灰（详情卡 / 节点卡 / 泳道头三处 + 焦点视图），
  `openConfirm` / `doClose` 再兜底一次；清空阻碍项后恢复。语义：阻碍项 = 现在通不过的地方。
- **拆目标对应阻碍**：`composeSplitPrompt` 注入「已知阻碍项」，每条目标对应一条阻碍；
  输出 JSON 增 `blocker`（照抄阻碍项短名，≤80 字），预览里可改，采纳后落盘 `goal.blocker`，
  目标详情卡只读显示「对应阻碍」；无阻碍时不出现该字段。
- **Prompt**（`lib/prompt.mjs`）：
  - 补全：闭环补 `blockers` 时出「证据要求」块（先读项目再写「缺」、落到模块 path:line、核对不了写未确认），
    格式要求「3–5 条 / 每条 ≤60 字 / 每次一行」，质量要求四条（哪一步跑不通、缺什么→挡在哪→模块、
    只写真的挡路的、一条一个阻碍）；目标补全仍是「约束」口径。
  - 计划 / 候选：闭环背景注入「阻碍」（`blockerLines` 一条一行，有裁剪预算）；目标候选额外注入「闭环阻碍」。
  - 拆构思：仍注入「目标约束」，不混成阻碍。
- **面板**：`INFO_FIELDS` / `EDIT_FIELDS` / `GEN_FIELDS` 换用 `blockers`；阻碍项行放宽到 4 行
  （一条一行看得全）；闭环历史快照 `compactLoopSnapshot` 保留 `blockers` / `blocker`。
- **校验**（`lib/core.mjs`）：`blockers` 只挂闭环、必须是字符串、>300 字给警告；
  `blocker` 只挂目标、≤80 字。
- **顺带修**：`scripts/build-cards.mjs` 默认路径从 `../web/cards.js` 改为按仓库根解析
  （以前从仓库根 `npm run build:cards` 会写到仓库外）。样例卡 `storyweft` 补阻碍项与 `blocker` 示例。
- **测试**：`scripts/prompt-mock.mjs` 增 13 项断言（阻碍项补全的证据/格式/契约、拆目标对应阻碍与
  `"blocker"` 契约、无阻碍时不带 blocker、目标仍是约束口径、计划/候选注入阻碍、长字段预算）；
  样例卡全模板 lint 零警告。
- 验证：`npm run preflight` 全绿；`npm run migrate:blockers` 干跑 + `--write` 在 3 个项目上核对
  （旧约束进备份、目标约束不动、阻碍项为空）；dev-host 走通「生成阻碍项 → 确认收敛置灰 → 清空后放行」；
  版本 0.11.1

## 0.11.0 — 目标 / 闭环改为手动确认；闭环项目留在泳道 + 闭环历史

- **需求**：0.10.6 让目标 / 闭环跟着记录自动级联闭环，任务完成后整条分支被折叠 / 移进「已闭环」区，
  用户以为出了 bug。要求：目标与闭环必须手动确认；闭环后项目里要有可回看的闭环历史；
  交互要直觉、不要「消失」。
- **关闭语义**：
  - 构思保持自动（记录全闭环且至少一次执行 → 自动写 `closed_at`）；
  - 目标 / 闭环：子项全部闭环后状态 `待确认收敛`（新状态），卡片 footer / 详情卡 / 泳道头出现「确认收敛」，
    点了才写 `closed_at`；`autoCloseTree` 与 host `applyActionResult` 都不再级联关闭目标 / 闭环
  - 面板 `canClose` 改为「叶子 / 构思（记录全闭环）/ 目标与闭环（子项全闭环）」三套规则；
    还有未闭环记录时构思不给「完成」；已闭环的构思再发起动作先重开它和上级
- **不再消失**：已闭环的非记录子节点默认折叠成 `▸ 已闭环 N` chip（绿色描边、点击展开）；
  关闭后 chip 闪烁 900ms（`prefers-reduced-motion` 关闭）+ toast 说明去向；执行记录继续常驻显示
- **闭环后去向**：闭环项目**留在主泳道**（删除底部「已闭环」区），lane 头显示「已闭环」，
  泳道头 / 项目菜单出现「闭环历史 / 开新闭环 / 重开」；「未收敛」筛选仍排除已闭环项目
- **闭环历史**：卡片可选顶层字段 `closed_loops[]`，存闭环**压缩快照**（结构完整，去掉 session / 计划全文；
  最多 10 条，超限丢最旧）；「确认收敛」时 push，重开当前闭环时移除同 id 条目，开新闭环时旧闭环留在历史；
  历史弹窗支持列表 + 只读缩进树回看；旧卡（`loop.closed_at` 非空但没有历史条目）进面板自动补一条
- **开新闭环**：已闭环项目可把当前闭环存入历史并换一张空闭环（新 id、待命名、待补验收）；
  有活跃会话时拒绝；重开闭环会把当前闭环拉回「待确认收敛」并移除历史条目
- **校验**：`lib/core.mjs` 新增 `closed_loops` 浅校验（数组、≤10、id/title/closed_at/ snapshot.kind=loop），
  旧卡无需迁移
- **测试**：新增 `scripts/closure-mock.mjs`（14 项：构思三态 / 目标·闭环 review / autoCloseTree 只关构思 /
  syncRawStatus 不误写 done），从 `web/index.html` 抠纯函数执行；`scripts/action-mock.mjs` 增 3 项
  「host 不级联目标 / 闭环」断言；两者并入 `npm run preflight`
- 验证：`npm run preflight` 全绿；dev-host 合成卡片浏览器走通「目标确认收敛 → 折叠 → 闭环确认收敛 → 留在泳道 →
  历史列表/只读树 → 重开移除历史 → 开新闭环」；截图 `preview-closure-history.png`；版本 0.11.0

## 0.10.6 — 构思状态随记录流转：进行中 / 已闭环，记录全闭环自动收口

- **现象**（2026-10-29 english-shadow）：构思卡的计划 / 执行 / 反馈记录全已闭环，构思却一直停在「规划中」，
  目标跟着永远 0/N，整棵树不收敛
- **根因**：0.8.0 把执行列改成会话记录后，`workKids` 把记录排除出「工作子节点」，
  而状态派生（`deriveState`）与自动闭环（`autoCloseTree`）都只看工作子节点——
  只挂记录的构思永远被判成「有内容、没子节点」= 规划中
- **状态派生**（`web/index.html`）：构思的子节点全是会话记录——只生成过计划仍算「规划中」；
  出现过执行记录 = 「进行中」；计划 / 执行 / 反馈都闭环且至少一次执行 = 「已闭环」。
  记录用节点上的 `raw.action` 判定（`conv()` 不再拷 `action`，`k.action` 永远是 undefined——第一版踩过）
- **自动闭环**（`lib/index.js`）：动作记录收尾（plan / exec / reflect done）后按同一判据给构思写 `closed_at`，
  并在子节点全闭环时逐级收口目标 / 闭环；面板 `autoCloseTree` 用同一判据补正旧卡片
  （进面板即显示正确，下次写盘把 `closed_at` 落下来）
- **重开**：已闭环的构思再次发起动作时先把它与上级重开（否则新记录挂在已关闭父节点下会被校验 422）；
  面板在记录还没全闭环时不渲染「完成」按钮
- **边界**：`status` 只做 schema 兼容（构思有执行记录写 `doing`，闭环写 `done`），状态语义仍由结构派生
- **测试**：`scripts/action-mock.mjs` 增 3 项（只出计划不闭环 / 记录全闭环自动闭环 / 同级未完成时目标不提前闭环）
- 验证：`npm run preflight` 全绿；用真实 english-shadow 卡片副本在 dev-host 核对：两条记录全闭环的构思
  显示「已闭环」并折进已关闭组、只生成计划的仍是「规划中」、有执行记录未闭环的显示「进行中」；
  手动关闭最后一个构思后目标与闭环逐级收口、`closed_at` 落盘；版本 0.10.6

## 0.10.5 — 停用 tgz：更新只走 link（本机）与 Git 仓库（将来）

- **问题**：仓库根目录攒了 21 个 `.tgz`（0.6.4 → 0.10.4，共 2.4 MB），每次发版都 `npm pack` 一份，
  再让用户去市场 UI 装文件。但本机 profile 是 `link:` 指向仓库——装 tgz 反而会把软链换成复制品，
  之后每版都得重装，和「改仓库即生效」的更新方式正面冲突
- **改法**：
  - 删除仓库根目录全部 `.tgz`；`.gitignore` 的 `*.tgz` 保留，注释改成「已停用，防误提交」
  - `INSTALL.md` 重写：新增 **§一 link 安装的本机更新法** —— 改代码 / `git pull` → 刷新面板即生效，
    改了 `lib/` 才重启 DSH；health 的 `version` 是模块加载时缓存，重启才变；并写明
    「不要再 `npm pack`、不要往市场装 `.tgz`，那会把 `link:` 换成复制品」
  - 删除 tgz 安装、升级、回滚三节；换机器 / 新 profile 改为装仓库目录（link），
    将来要装到没有仓库副本的机器就走 GitHub 仓库（暂不设计）
  - `scripts/real-plugin-check.sh`：一次性 profile 改为 `dsh plugin add <仓库目录>`（link），不再打包
  - `scripts/verify-tarball.mjs` → `scripts/verify-package.mjs`：按 `package.json` 的 `files` 白名单
    复制到临时目录再验 host/client 契约，**不再 `npm pack`**；`preflight` 的段名与 npm script 同步改名
  - `README.md` / `docs/dev-setup.md` 安装口径同步：分发方式只剩「本地目录（link）」与「Git 仓库」
- **边界**：npm 包分发（`npm publish`）本次不考虑；要装到没有仓库副本的机器时直接从 GitHub 仓库装，另开一轮
- 验证：`npm run preflight` 全绿（`verify:package` 白名单校验 + host/client 契约）；仓库根目录 `.tgz` 归零

## 0.10.4 — 卡片里残留的 `running` 不再画成「运行中」：跨机旧快照降级为「进程已不在」

- **现象**：用 git 同步了 `.dsh/rotation.json` 之后，另一台机器的面板把执行卡画成
  「运行中 · 329m43s」且计时一直涨，构思卡的「执行计划」永久锁灰；卡片本身却已经是「已闭环」
- **根因**：`session.status` 是**启动那台机器的运行时快照**——`makeRecord` 建记录就落 `starting`、
  运行中回写 `running`，这些瞬间都会随卡片进 git。另一台机器上没有对应的 run（`runMap` 为空），
  面板只能退回读卡片快照：`staticRun()` 把 `running` 当真，`elapsedMs` 还按
  `Date.now() - started_at` 现算。会话被中断（DSH 关掉 / 机器休眠 / 正好在中途 commit）时，
  卡片永远停在 `running`；再点一次「完成」只写 `closed_at` 不动 `session.status`，
  于是「已闭环 + 运行中」同时出现
- **改法**（只动读取端，`web/index.html`）：
  - `staticRun()`：卡片快照里的 `starting` / `running` 一律降级成 `stale`（现成文案「进程已不在」），
    `elapsedMs` 只在有 `ended_at` 时算，不再按现在回算
  - 详情卡「在途 X 天」改成只看本机活动 run，不再信卡片里的 `session.status`
  - 覆盖 `runBadge` / `sessionMarkup` / `recordMarkup` 与所有按钮锁定判断
- **测试**：新增 `scripts/stale-run-mock.mjs`（10 项）并挂进 `npm run preflight`：
  从 `web/index.html` 抠出 `staticRun()`，断言 running/starting → stale、耗时不再涨、终态不变
- **边界**：卡片里的 `running` 字面量不清、宿主写端不改——host 侧没有任何代码读这个字段，
  清文件只会把「两台机器同时写同一个 JSON」的 git 冲突风险引进来。要跨机显示
  「另一台机器真的在跑」需要 `session.machine` + `heartbeat_at`，另开一轮
- 验证：`npm run preflight` 全绿（含新 mock 10 项）；headless Chrome 实测一张带
  `session.status: "running"` 的卡片渲染成「进程已不在」、「执行计划」按钮可用；
  旧版同样的卡片会渲染成一直涨的「运行中」

## 0.10.3 — 卡片写回不再留 `.bak`：`rotation.json` 是唯一事实来源，历史交给 git

- **问题**：每次写卡片（`PUT /api/cards`、服务信息收集写回、迁移脚本）都先复制一份
  `rotation.json.bak`，于是每个项目里多出一个没人维护的配置文件；项目本身有 git，
  自建备份纯属重复，还容易误以为 `.bak` 才是可回滚的版本
- **改法**：`lib/store.mjs` 的 `writeCard` 去掉写前 `copyFile(..., '.bak')`；同步去掉
  `scripts/migrate-single-idea.mjs` 的 `writeCardAtPath`；原子写（tmp + rename）保持不动——
  写失败不会留半截文件，回滚靠 `git checkout -- .dsh/rotation.json`
- **文案**：面板「删除节点」确认框、README、`docs/architecture.md`、`lib/index.js` 注释同步，
  不再承诺有 `.bak` 备份
- **清理**：english-shadow / demand-collection / story-weft 三个 workspace 里已生成的
  `rotation.json.bak` 删除（english-shadow 的那份原本被 git 跟踪，随删除一起提交）
- 边界：`migrate-single-idea` 的 `<卡片>.single-idea-backup.json` 不动——那是被移出的构思数据，
  不是配置文件备份
- 验证：`npm run preflight` 全绿；版本 0.10.3

## 0.10.2 — 服务信息收集按项目并发：不同项目同时收集，不再全局 409

- **现象**：english-shadow 正在收集时，点 demand-collection 的「服务信息收集」被 409
  「有一个项目正在收集服务信息，先等它结束」。面板本身是按项目隔离的（`collecting` 以卡片文件为 key），
  但 host 的闸门是全局的：`runner.list().find(... PENDING_SERVICES.has(r.key))` 只看「有没有任意收集在跑」
- **修复**（`lib/index.js` 的 `POST /api/services/collect`）：闸门收窄成「同一项目串行」——
  不同项目的草稿 / 卡片互不相干，可以同时跑；全局仍按 `/api/run` 同一口径受
  `ROTATION_MAX_CONCURRENT`（默认 3，含其它会话）限制，超了返回 429 并说明原因
- **面板**：两个项目几乎同时完成时，第二个结果不再静默顶掉已打开的预览，改为 toast
  「X 收集完成 · 点它的「服务信息收集」查看」；草稿已落盘，点回去能恢复
- **测试**：`scripts/services-collect-mock.mjs` 扩到 27 项，新增「A、B 同时收集 200」「同项目第二次 409」
  「超过 ROTATION_MAX_CONCURRENT 返回 429」「B 草稿独立落盘」；已并入 `npm run preflight`
- 验证：`npm run preflight` 全绿；临时 dev-host + 假 agent 浏览器实测两个项目同时收集，
  两份草稿独立、预览只弹一个、另一个可恢复；版本 0.10.2

## 0.10.1 — 模板会话挂 preset；记录节点的 session 位不再被普通会话覆盖

- **现象**（2026-10-29 english-shadow 实测）：计划记录卡上显示「计划 · 会话交回计划」，
  但点进去那条会话从没发过 `/plan`——会话头没有 `agentPreset`，工具集只有 15 个团队/记忆工具
  （没有 `bash` / `read` / `write` / `exit_plan_mode`），首条消息是 `给出执行步骤` 模板、
  `task_id: "steps"`，模型自己在 reasoning 里写 "No bash tool available. So I cannot inspect files."，
  那份 6652 字「执行步骤」是凭记忆编的
- **根因 1**：面板「prompt 模板 → 发起」与记录卡「再跑一轮」都走 `POST /api/run`，
  而 `/api/run` 调 `runner.start({project,nodeId,prompt,taskId})` 不传 `mode`，
  `mountPreset` 因此默认 `false`——会话创建时不挂 agent preset，`/plan`、`bash/read/write`
  全都不在（生成计划走的是 `/api/action/plan`，那条路一直是对的：同 host 的 exec 会话
  带 `agentPreset: standard` 且有 `/plan off`、`/goal` 两条 `command/run`）
- **根因 2**：普通会话跑完 `onFinish` 会 `persistSession`，把整条 snapshot 盖到目标节点的
  `session` 上；目标节点正好是「计划」记录节点，于是计划记录显示成了那条普通模板会话
- **修 1**：`/api/run` 显式传 `mountPreset: true`，模板会话与动作会话一样拿到
  `bash / read / write / plan-mode`
- **修 2**：`persistSession` 遇到带 `action` 的记录节点直接返回；记录节点的 `session` 位只由
  `applyActionResult` 写
- **测试**：`scripts/action-mock.mjs` 新增 5 条断言（`POST /run` 起会话、模板会话挂 preset 且
  真的 `mount()`、记录节点 `session` 不被覆盖、记录节点结论不变），并入 `npm run preflight`
- 验证：`npm run preflight` 全绿；版本 0.10.1
- **未做（同一类问题，另行决定）**：`candidates` / `fill` / `services-collect` 三个模板端点仍按
  轻量工具集跑；`dispatch` 在命令不可用时仍只写日志静默退回提示词，卡片上看不出「没进计划模式」

## 0.10.0 — prompt 第 2 阶段：生成计划补证据要求，`/goal` 改发计划指针，候选加差异轴

- **根因**：`docs/prompt-audit/` 一直是方案态（`templates.md` 明写「不是已落地的代码」），
  所以面板「发送预览」里看到的仍是旧模板；而且三个阶段瓶颈性质不同——计划缺证据通道、
  执行缺信息通道（english-shadow 实测完整正文 4182 字 vs `/goal` 240 字，25 步被截到第 1 步）、
  候选缺「几条合起来覆盖决策空间」这个目标。继续堆文案解决不了后两个
- **生成计划**（`composePlanPrompt`）：加 `证据要求`（path:line / 命令输出 / 先复现 / 未决写假设）、
  `任务` + 成功标准、`非目标`、闭环 `约束`、`场景`、`已有计划`、`引用`；
  `验收` 与背景里的目标验收去重（同一事实只出现一次）；步骤要求「文件 / 命令 / 预期 / 验收项」
- **执行**（`composeGoalObjective`）：常态改「计划指针」——读 `<ws>/.dsh/rotation.json` 中
  `id=<构思 id>` 节点的 `plan`（goal/steps/verify），240 字花在「计划在哪、怎么执行、怎么收尾」；
  没有 workspace 时退回 240 字内联压缩版（目标 + 前 4 步 + 前 2 条验证）
- **候选**（`composeCandidatePrompt`）：补 `constraints` / `scenario` 注入；要求每条落在不同
  差异轴（机制 / 数据流 / 复用资产 / 验证方式 / 范围边界）、标题能看出走哪条路；
  构思候选 `strength` 必须显式对比另两条，禁用「最小 / 最强」这类没有对比对象的词；
  修 `count ≠ 3` 时文案写死的问题；补 `示例` 块
- **规范同步**：`BLOCK_LABELS` / `docs/prompts.md` / `web/index.html` 的 `PROMPT_BLOCKS`
  三处新增 `场景` `证据要求` `非目标` `示例`（此前 `场景` 三方漂移）；
  `/goal` 计划指针与「验收去重」写进 `docs/prompts.md` 的结构规则
- **测试**：`scripts/prompt-mock.mjs` 新增 22 条断言（新块存在性、场景/约束夹具、
  验收去重、指针通道与无 workspace 退回、候选契约分支、长字段卡片仍 ≤1500 字且零 lint 警告）
- **顺手修的真 bug**：`wrapLine` 的续行前缀没算进 72 列预算，续行稳定超宽 2–4 列；
  真实卡（english-shadow）一注入长约束/场景就冒出 4 条 `line-too-long`。续行改按
  `max - width(pad)` 计算窗口；同时给场景/约束/目标验收加裁剪预算（截断标「…（全文见卡片）」），
  实测该卡的生成计划从 1683 字收到 1433 字
- 验证：`npm run preflight` 全绿（prompt 结构 / 动作链路 / 注册表 / 打包产物）；版本 0.10.0
- 仍是方案态（未落地）：`exec` 退路正文的 `失败处理`、`reflect` 的已有经验注入、
  `split` / `ideas` 模板改写——见 `docs/prompt-audit/templates.md`

## 0.9.2 — 项目菜单：服务信息收集自动填 services，start 按平台挑命令

- **需求**：项目列右上角的 `✕` 只做「移除」，服务还得手写 `rotation.json`。改成项目名右侧 `⋯` 菜单：
  **服务信息收集**（AI 会话读项目 → 预览探活 → 确认后写回 `services`）与 **移除项目**
  （沿用原语义：只取消注册表登记、保留 `rotation.json`，仍要二次确认）
- **平台化 start**（用户要求 mac / windows 各存一条，不同平台点 start 跑对应命令）：
  `lib/services.mjs` 新增 `resolvePlatformValue` / `platformKeysOf` / `resolveCwd` / `normalizeServices`；
  `start` / `stop` / `cwd` 支持字符串或 `{ mac, windows, linux, default }` 映射；
  `GET /api/services` 每个服务多返回 `startCommand`（当前平台真正会执行的命令）、`startPlatforms`、`cwd`；
  缺当前平台命令时 `一键拉起` 不出现，服务块提示缺哪一端（不会拿另一平台的命令硬跑）
- **收集链路**：`lib/prompt.mjs` 新增 `composeCollectServicesPrompt`（JSON 契约、要求 mac + windows 两条命令与证据）；
  host 新增 `POST /api/services/collect`、`GET /api/services/collect`、`POST /api/services/probe`、`PUT /api/services`；
  结果落草稿 `~/.dsh/rotation/services/<卡片>.json`（关面板不丢），确认后才写回；
  `PUT` 走 `enqueueCardWrite` + `writeCard`（校验 / `.bak` / 原子写），写回后清草稿
- **面板**：两处项目头（矩阵泳道 + 聚焦视图）把 `✕` 换成 `⋯`（`aria-haspopup` / `aria-expanded`，
  Esc 与点外部关闭）；收集时服务块显示进度；预览弹窗逐条探活（在线 / 离线 / 超时）、
  url 与 mac / windows 命令可改、新服务默认勾选、已有同 id 默认不勾（勾了才覆盖）；
  写回后服务块多一行「启动（mac）…」；`一键拉起` 确认弹窗显示平台 + 命令 + 工作目录
- **兼容**：旧宿主（服务没有 `startCommand`）由面板按字符串 `start` 兜底；旧卡片里的字符串 `start` 继续有效；
  `rotation/v1` 校验放宽为「字符串或平台映射」，旧的字符串写法不会被 422 拒掉
- **测试**：新增 `scripts/services-collect-mock.mjs`（23 项：会话 → 草稿 → 平台解析 → 探活 → 写回 → 清草稿 →
  非 JSON 不写卡片 → 缺平台命令拒绝启动），并入 `npm run preflight`；
  `scripts/prompt-mock.mjs` 补 6 项收集 prompt 断言（首行 / 两端命令 / JSON 契约 / lint / 已有服务参考）
- 验证：`npm run preflight` 全绿；临时 dev-host（真实 `lib/index.js` + 假 agent）在浏览器里走通
  「⋯ → 服务信息收集 → 预览探活 → 写回 / 移除项目确认」；矩阵泳道与聚焦视图截图核对，无 `✕`、菜单两处都有；
  宿主（DSH）重启后新接口才生效——只刷新面板会看到新 UI、但收集会命中旧路由；版本 0.9.2

## 0.9.1 — 注册表按「本机可见」解析：另一台机器登记的项目不再挡住添加

- **根因**：`~/.dsh` 走 git 同步，`rotation/registry.json` 是共享文件，但 `workspace` 是各机器的绝对路径。
  2026-10-28 一次「同步本机注册表」把 Windows 的 `I:\dev\business\english-shadow` 写进来、覆盖了 Mac 的两条登记：
  卡片路径读不到 → `/api/cards` 返回 error 条目 → 面板按 `x.card` 过滤 → 显示「还没有项目」；
  但 `POST /api/projects` 仍拿整份注册表查重 → 添加同 id 项目永远 409「项目 id 已存在」，两个视图各说各话
- **修复**（`lib/store.mjs`）：新增 `isLocalEntry` / `partitionRegistry`——`workspace` 目录不在本机的条目视为
  「另一台机器的登记」：`listProjects` 不返回（面板、`/api/workspaces` 已登记集合、`findProject` 只认本机），
  `addProject` 的 id / 目录查重只看本机，`removeProject` 只删本机；写回时整份列表保留别的机器条目，
  git 同步不再互相冲掉。本机登记但卡片已丢的条目改为「接管」，不再 409
- **数据**：本机两条真实项目（english-shadow / demand-collection）按新口径重新登记（复用原卡片，不写模板）；
  Windows 的 `I:\` 残留条目已从本机注册表移除（`git show ed5b20b:rotation/registry.json` 可查，
  另一台机器升级后点一次「+ 项目」即可重新登记）；`~/.dsh` 里 `rotation/registry.json` 的改动留给用户自己提交
- **测试**：新增 `scripts/registry-mock.mjs`（12 项断言：别的机器条目不显示 / 不占 id、写回保留、真重复仍 409、
  死卡片接管、移除只删本机），并入 `npm run preflight`
- 验证：`npm run preflight` 全绿；dev-host 复现原场景（注册表只有 Windows 条目）→ POST 添加 200、
  `GET /api/cards` 返回 1 张卡、注册表两条并存；真机面板刷新后 english-shadow / demand-collection 两泳道回归；版本 0.9.1

## 0.9.0 — prompt 结构统一：首行任务、空行分块、先看再发

- **根因**：动作 prompt 被 `oneLine()` 压成一行塞进 `/plan`，人和模型都只看到一段糊墙；
  host 的 `buildPlanTask / buildExecPrompt` 与面板的 `composePrompt` 各写一份格式、先后漂移
- **唯一实现** `lib/prompt.mjs`：`composeTaskPrompt` / `composePlanPrompt` / `composeExecPrompt` /
  `composeReflectPrompt` / `composeGoalObjective` / `composeSplitPrompt` / `composeIdeaPrompt` /
  `composeCandidatePrompt` / `composeFillPrompt` / `actionCommand` / `lintPrompt`；
  host 与面板不再各拼一份
- **格式规范**（`docs/prompts.md`）：首行 `<动作> · <对象>`、空行分块（背景 / 当前节点 / 任务 /
  验收 / 约束 / 输出 / 提交方式）、一行一个事实、单行 ≤72 列超宽自动折行；不用 `#` / `**`
  （DSH 用户气泡是 `white-space:pre-wrap` 纯文本，不渲染 markdown）
- **发送编排**：`/plan\n<多行正文>`（`parseCommand` 只切命令名，换行保留，气泡里就是分段的样子）；
  `/goal` 仍单行；命令不可用或失败时退回同一份正文
- **面板**：Prompt 段每行 = 标题 + 摘要；点标题展开结构视图，可切「编辑原文」；
  「发起」「生成计划」「执行计划」都先开**发送预览**（结构视图 + 可编辑 + 会发出去的命令），
  确认后才发送，取消不发任何东西；执行预览可改单行目标
- **接口**：`GET /rotation/api/prompts?file=&nodeId=[&action=plan|exec]`（只读）；
  `POST /api/run` 的 `prompt` 改为可选（缺省由 host 按 taskId 合成）；
  `POST /api/action/plan|exec` 接受 `prompt` / `objective` 覆盖，原样发送
- **测试**：新增 `scripts/prompt-mock.mjs`（样例卡 53 节点 / 139 模板 / 42 动作 prompt 的结构 lint、
  `/plan` 多行与 `/goal` 单行、JSON 契约字面量、模板优先级、lint 反例），并入 `npm run preflight`；
  `action-mock` 补多行正文、覆盖发送、命令退路断言
- 验证：`npm run preflight` 全绿；dev-host + Playwright 走通 查看 / 编辑 / 计划预览 / 执行预览 /
  发送，控制台零错误；版本 0.9.0

## 0.8.3 — 「查看会话」挪到节点卡下缘，点了直接切到 DSH 会话页

- 详情卡的「查看会话」与「在 DSH 打开」合并成一个按钮，移到每张节点卡的下缘（`.tfootline`），
  只在卡片有会话时出现：运行中的优先，其次卡片落盘的 `session.id`，最后构思的 `plan.session`
- 点击不再只弹面板内全文：面板把 `{type:'rotation-open-session', sessionId, reqId}` postMessage 给宿主，
  `lib/client.js` 收到后调 `ctx.get('uiWorkspace').openSession(id)`，DSH 主区直接切到那条会话
- 宿主侧回执 `rotation-open-session-result`：失败或 1.5s 无响应时，面板退化为弹会话全文并提示原因
  （旧版「在 DSH 打开」只发消息、宿主没监听，点了是假成功）
- 独立打开（非 iframe）时明确退化：直接弹全文，不再声称「已在 DSH 中切换」
- 验证：`npm run preflight` 全绿；Playwright 断言 9 张卡里 7 张带按钮、详情卡动作行只剩
  「再跑一轮 / 最近会话」、独立打开点击退化弹全文、模拟宿主回执 ok / 失败两条路都按预期；
  `lib/client.js` 用 stub ctx 单测：同源消息转发到 `openSession`、跨源忽略、缺 `uiWorkspace` 回 `ok:false`

## 0.8.2 — 生成计划 / 执行计划真的进 plan 模式（会话挂 agent preset）

- 根因：`lib/runner.mjs` 取 preset 组合用的是 `ctx.agents.composeAgent`，可这个方法在 DSH 的
  `agents` 服务上不存在（组合入口是 `agentPresets` 注册表），`composed` 恒为 `undefined` →
  计划/执行会话没挂任何 preset。`/plan`、`/goal`、`exit_plan_mode` 都挂在 preset 里，
  命令不存在时 `ctx.commands.execute` 返回 `undefined`，于是静默退回纯提示词：
  会话开头没有 `/plan`、没有 plan 徽标、工具集里也没有 `bash/read/exit_plan_mode`
- 修法：`composeSessionPreset()` 走 `ctx.get('agentPresets')`：`resolve()` 取默认 preset 再
  `mount()` 到 agent ctx（`sessionController.composeAgent` 在服务对象上不可见，试过但不是入口）；
  **只有 plan / exec 会话挂 preset**（补全 / 候选 / 拆目标 / 反馈继续用轻量工具集），
  `meta.agentPreset` 一并写进会话头
- 计划拿到就收手：捕获 `exit_plan_mode` 的计划后中断还挂在「计划审批」上的回合，
  计划只落盘、不执行；执行仍走「执行计划」按钮（同会话 `/plan off` + `/goal`）
- 停回合改用真实的 `agent.cancel()`（原来的 `agent.interrupt()` 在 DSH 上不存在，
  超时 / 取消其实没停掉会话）
- `scripts/action-mock.mjs` 补 4 项断言：计划会话挂了 preset、preset setup 执行、
  拿到计划后中断回合、执行复用已挂 preset 的同一 agent（17 项）
- 版本 0.8.2；验证：`npm run preflight` 全绿；用 `rotationtest` profile 起独立 DSH 实例
  真跑一次「生成计划」，会话日志里有 `command/run plan`、`plan/mode active`、
  `exit_plan_mode` 工具，计划写回 `idea.plan`

## 0.8.1 — 构思去掉「方案」字段；执行记录只留只读信息

- 构思节点不再有「方案」：详情卡的可填行、「生成 N 项」入口、节点卡摘要、AI 拆构思（prompt / 预览 / 写入）
  与 host 补全字段（`FILLABLE_BY_KIND.idea`）全部去掉；构思只留标题，做法交给「生成计划」
- prompt 模板：「拆出构思」「重新生成构思」不再要求写方案要点，改成只给方向标题
- prompt 上下文：移除 `idea.approach` / `node.approach`（旧 rotation.json 里写了这两个键会被安静忽略，
  `lib/core.mjs` 的 `CTX_KEYS` 不动，旧配置不报错）
- 执行记录（`action=plan|exec|reflect`）只留动作 / 会话 / 耗时 / 结果：去掉「验证」「证据」可填行、
  记录上的「生成」入口和「写进证据」按钮；节点卡也不再显示 `验证：…` 摘要
- 旧数据里的 `approach` 原样留在 JSON 里，面板不再展示，不做迁移
- 版本 0.8.1；实测：`npm run preflight` 全绿；Playwright 打开构思 / 计划记录 / 闭环 / 目标四张详情卡断言
  （构思无「方案」行、记录无「验证/证据」行与生成按钮；闭环与目标的字段、生成按钮不变）

## 0.8.0 — 构思动作化：生成计划 / 执行计划，执行列改为会话记录

- 构思卡移除「生成候选 / 候选池」，改为「生成计划 / 执行计划」两个手动动作；目标卡与闭环卡保留候选池
- 生成计划：起普通 DSH 会话 → `/plan` → agent 调研后用 `exit_plan_mode` 交计划，落到
  `idea.plan{goal,verify[],steps[],doc,at,session}`；面板计划书区只读展示目标 / 验证 / 步骤 + 全文弹窗
- 执行计划：同一 `sessionId` 上先 `/plan off` 再 `/goal <objective>`；runner 按 `ctx.goals.get(agent).phase`
  判定终态（active/paused 等 goal 续轮、complete → done、blocked → failed），另有 3s 轮询兜底
- 反馈提炼：执行记录 done 后自动在同一会话追问一次，解析 JSON 写入 `loop.lessons[]`（按 text 去重、≤5 条）
- 「执行 · 验证 · 反馈」列改名「执行验证反馈记录」：一次会话一条 exec 记录
  （`action=plan|exec|reflect`，带会话状态徽标与失败错误摘要）；**已完成记录常驻显示，不参与「已关闭 n」折叠**
- host：runner 支持同会话续跑、斜杠命令下发（`ctx.commands.execute`，服务缺失时退回提示词）、
  `exit_plan_mode` 计划捕获、goal phase 轮询；新增 `POST /api/action/plan|exec|reflect`；记录回写落到记录节点
- 校验：`rotation/v1` 新增可选 `idea.plan` / `loop.lessons` / `exec.action`；`action=plan|reflect` 的记录不强制 `verify`
- 样例：新增 `samples/execution-records.rotation.json`；新增 `npm run mock:action`（假命令服务 + 假 agent
  走通 计划 → 执行 → 提炼，13 项断言），并纳入 `npm run preflight`
- 面板：构思详情加计划书；闭环详情与「信息 · 操作」栏加经验积累；统计 / 进度 / 自动闭环都排除记录节点
- 版本 0.8.0；实测：`npm run preflight` 全绿；Edge headless 渲染 + 生成计划 / 执行失败点击链路通过

## 0.7.2 — 候选池：点完「添加」行内立刻变「已添加」，确认后自己退场

- 点「添加」后该行立刻切成绿色 `✓ 已添加`、正文降透明度、按钮禁用（防连点重复提交），
  0.5s 后整行收缩消失，不再留在列表里占注意力
- 行内只认前端一次性 uid，服务器索引在每次操作时现算：连加两条不会错位写成别的候选
- 标题计数与「清空候选池 / 关闭」按钮跟着剩余条数实时换挡；空池显示「本次已加入 N 条子节点」，
  并藏掉无意义的「取消」
- 删除同样按行退场，不再整窗重开
- 修：从详情卡打开候选池后点「添加」，按钮点击冒泡到全局 handler 会把详情卡关掉，
  看起来像「什么都没发生」；现在 `#ask` 内的点击不再触发关详情
- 版本 0.7.2
- 实测：Playwright 16 项断言全过——行即时带 `data-added`、按钮文案 `✓ 已添加`、退场后剩 2 行、
  连加两条写成 `候选甲 / 候选乙`（无索引错位）、空池文案与按钮换挡、详情卡保持打开、无 JS 报错

## 0.7.1 — 「生成候选 / 候选池」下放到节点卡，两处都能点

- 节点卡底部操作行新增 `生成候选` / `候选池 n`（与详情卡同一套动作），
  不用点开详情就能发起候选生成、挑候选；详情卡里的两个按钮保持不变
- 候选条数按项目批量取：host 新增 `GET /api/candidates/counts?file=`，
  面板渲染前一次灌好，节点卡首帧就显示 `候选池 n`，不是每节点一个请求
- 计数槽位定宽（`.cand-n`），数字变化不改变按钮宽度，节点卡不会因刷新换行长高
- 候选池为空时按钮置灰；置灰按钮不吃点击，点它等于点卡片 → 打开详情
- 候选生成完成 / 加入 / 删除 / 清空后，节点卡与详情卡同步换挡
- 版本 0.7.1
- 实测：`GET /candidates/counts` 返回 `{gmvrxyo8h1:2, gmvrxyo8h2:1}`；
  节点卡 footer 顺序 `完成 / 生成候选 / 候选池 2`；点节点上的「候选池 2」弹出 2 条；
  详情卡仍是 `生成候选(置灰) / 候选池 2`；布局漂移 0；页面无 JS 报错

## 0.7.0 — 候选池：先看候选，再决定落哪个子节点

- 节点卡片上不再有增删按钮（`+ 目标 / + 构思 / 长按删除` 全部移除），
  增删改只在详情卡里做，操作更保守
- 详情卡动作行改为：`生成候选` / `候选池 n` / `手动添加子节点` / `复制 JSON` / `删除节点`
- `生成候选`：闭环/目标/构思三级可用；调会话产出 3–6 条候选目标，
  结束时写入候选池；候选池非空时按钮置灰
- `候选池`（为空时置灰）：逐条「添加」（写入为真实子节点）或「删除」，
  底部可「清空候选池」
- host 新增 `GET /api/candidates`、`POST /api/candidates/{generate,adopt,delete}`；
  候选存在 `~/.dsh/rotation/candidates/<file>__<node>.json`，不污染用户卡片
- runner snapshot 增加 `candidatesAdded` / `candidatesError`
- 版本 0.7.0
- 实测：生成 3 条 → 候选池 3 → 加入 1 条（自动生成唯一 id `c-loop-c1`）→ 删 1 → 清空；
  手动添加子节点写盘成功


## 0.6.19 — 生成后能真正看到填充

- 修「点生成，内容不填充」：会话状态变 done 时，host 的 onFinish 还在写卡片，
  面板却已经 reload → 拿到的是旧卡片，之后再没有刷新
- runner snapshot 增加 `fillApplied` / `fillError`；host 在 onFinish 里把回填结果挂到 run 上
- 面板改为等到 `fillApplied`（或 `fillError`）出现才 reload 并提示：
  成功「已生成并写入：约束」，失败「生成结果没写进卡片：…」
- 版本 0.6.19
- 实测：清空目标 constraints → 点「生成 1 项」→ 详情卡约束即刻出现内容，
  toast「已生成并写入：约束」


## 0.6.18 — 位置并发：上游生成时冻结子节点

- 并发不再只看数量，更看位置：某节点有会话在跑（starting/running）时，
  **它的所有后代**都不允许再发起会话或「生成」
- host 侧硬约束：`/run`、`/fill` 命中祖先在跑 → 409 并说明是哪个上游在生成
- 面板侧：后代卡片淡化（opacity .46 + 灰度）并显示「⏸ 上游生成中」，
  点发起/生成会 toast 提示；轮询 runs 后增量刷新冻结态（不重建 DOM）
- 版本 0.6.18
- 实测：父节点发起后，子节点 `data-frozen=1 / opacity 0.46 / ⏸ 上游生成中`；
  对子节点 POST /run 与 /fill 均返回 409「上游节点「…」正在生成」


## 0.6.18 — 删除按钮移到详情卡

- 从矩阵节点卡里彻底移除删除按钮（含头部小 × 形态）
- 改到「点击节点后弹出的详情卡」头部：位置在关闭按钮 ✕ 左侧，🗑 图标，
  默认半透明，悬停变红底；长按 0.8 秒蓄力填充，满格删除，松手归零
- 只有叶子节点（非闭环根）才出现；删除后详情卡自动关闭并刷新卡片


## 0.6.17 — 删除按钮收进卡片

- 「长按删除」从卡片 footer 挪到**卡片头部右上角**，做成 16px 圆形图标（×），
  默认 `opacity:0`，卡片悬停 / 键盘聚焦时才显形，不再出现在操作区里
- 蓄力填充沿用同一套逻辑（红色从左往右，满格删除，松手归零）


## 0.6.16 — 构思也有「抽卡」：AI 拆出 3 条候选再挑

- 目标节点的 `+ 构思` 改成二级菜单：`AI 拆出构思`（生成 3 条供挑选）/ `手动添加构思`
- 拆构思 prompt 给足上下文：目标标题与验收、目标约束、所属闭环意图、落地场景流程、
  已有构思/执行项；要求 3 条**不同实现路线**，各带「方案要点 + 差异 + 代价」，
  只输出 `{"ideas":[{"title","approach"}]}`
- 预览弹窗：默认全选，标题与方案都可改，取消勾选的不写入；
  沿用 `split` 草稿机制（关掉面板也能恢复），支持「重新生成」
- 写入：按选中条数创建 idea 子节点（带 approach），并把已闭环的祖先链重新打开


## 0.6.17 — 详情卡移除「聚焦项目」

- 聚焦是全局视角操作，不属于单个节点卡片：动作行去掉「聚焦项目」，
  只保留「完成 / 重开 / 复制 JSON」等与节点本身相关的动作
- 项目聚焦入口仍可从项目信息栏（右栏「聚焦」）进入


## 0.6.16 — 叶子节点长按删除

- 没有子节点、且不是闭环根的节点卡片，footer 多一个「长按删除」按钮
- 交互：按住 0.8 秒蓄力，红色从**左往右**填满 100% 才真正删除；
  中途松手 / 移出按钮 / 失焦 → 立刻回退到 0，什么都不发生
- 删除走现有写回路径（`{card, allowIncomplete:true}`），删父节点最后一个子节点时整条 children 收掉
- 闭环根节点不允许删除（避免卡片失去 loop）；有子节点的节点也拒绝，并给 toast 提示


## 0.6.16 — 详情卡贴着被点的节点出现

- 修「聚焦视图里点子节点，卡片飞到很远」：`_openDetail` 原来用 `querySelector` 取第一个
  `.tnode[data-nid]`，可能是矩阵里那个**隐藏**节点（rect 全 0），于是卡片被摆到左上角
- 现在按可见性挑锚点（宽高、上下、左右都在视口内），都不可见时退回**点击坐标**定位
- 节点点击时把 `{x,y}` 传进 openDetail，作为不可见锚点的兜底
- 版本 0.6.16
- 实测：把锚点节点隐藏后带 (900,500) 打开详情，卡片落在 (912,493)


## 0.6.15 — 标题改为行内编辑

- 标题很短，不再弹大编辑框：点击原地变成输入框（宽度铺满标题行），
  Enter / 失焦保存，Esc 取消，保存后详情卡与矩阵卡片同步
- 其它长字段（约束/验收/落地场景流程等）仍走大编辑器


## 0.6.15 — 所有字段都用可拖拽条目

- 不再区分「有没有编号」：编辑器**始终**用条目卡（左标签栏 + 右内容）
- 无编号文本：按空行切段，每段一张卡，标头只有 `⠿` **不带序号**；
  单段无编号也照样是一张可拖拽卡
- 无编号的序列化：用原来的空行分隔拼回去，不改动正文内容
- 有编号的（`1) A. 一、 -`）保持原行为：标头带序号、拖拽后重排 1)2)3)


## 0.6.14 — 标题可编辑（修）

- 详情卡标题（`h3.detail-title`）点击无反应：`startEdit` 只从 `.detail-row` 取节点，
  而标题不在行内 → 直接 return。改为优先读元素自身 `data-nid/data-proj`，行内元素走原路径
- `FIELD_LABEL` 补 `title:'标题'`，否则编辑器标题栏显示英文键名 `title`


## 0.6.14 — 去掉正文里的重复序号

- 条目正文里自带的「步骤3:」「第2步」「③」「(4)」这类前缀在进入条目模式时被剥掉，
  顺序只由左侧序号表达；拖拽重排后不会再出现「编号变了、正文还写着步骤3」的错位
- 只剥前缀，不动正文其余内容（「总验收：1)-4) 全过…」这种非前缀序号保留）
- 取消（Esc / 取消按钮 / 点外面放弃）不会写回，原文保持不变；只有保存才落盘


## 0.6.13 — 条目卡改为左右两段

- 每条改成「左侧标签栏 + 右侧内容区」：左栏 86px，放拖拽把手 `⠿` 与序号，**垂直居中**
- 右侧内容换行时左侧序号依然上下居中（grid `align-items:stretch` + head 内部 flex 居中）
- 修正文自适应高度：先前在浮层还是 hidden 时量 `scrollHeight`（得到 0），
  内容被裁成一行；现在显示后量一次 + rAF 再量一次，输入时按需重算


## 0.6.12 — 字段编辑器：条目化 + 拖拽排序

- 多条目文本（`1) 2) A. 一、 -` 开头）自动切换成**条目卡**：每条一块马卡龙浅色底，
  标头显示拖拽把手 `⠿` + 序号 + 首句摘要，正文是独立文本区（自动增高）
- 拖拽标头即可重排，松开后自动重排序号（阿拉伯数字 / 字母 / 中文序号按原风格）
- 单段文本（没有编号）仍用原来的整块文本框；两条及以上才进入条目模式
- 修「一次点击关两层」：关编辑器的点击用消费式标记 + 600ms 兜底，不再穿透关详情卡；
  条目间切换焦点不再误判为「点了外面」


## 0.6.11 — 四种状态自动流转（未开始 / 规划中 / 进行中 / 已闭环）

- 详情面板移除「状态」下拉；状态按结构自动派生：只有标题→未开始；有内容且无子节点→规划中；
  有子节点未全闭环→进行中；子节点全闭环→已闭环
- 子节点全闭环时**自动向上闭环**（自动写 `closed_at`，不再需要点「确认关闭」）；叶子点「完成」即闭环
- 已闭环的节点被加子节点 / 重开时，该节点与祖先自动回到进行中
- 阻塞不再靠手动状态位：`issues` 非空即标红，「仅看阻塞」筛选同源
- 打开面板时把旧数据里「子节点全闭环但父节点没关」的结构补正；落盘时 `status` 自动同步为 `plan/doing/done`
- KPI 与归档区文案统一为「已闭环」
- 验证：Playwright 10 项断言（四态显示、阻塞标记、无状态下拉、关子节点→父自动闭环并落盘、
  级联到整条闭环自动收口、移入归档、零前端异常）全过

## 0.6.10 — 修复「写入失败：校验未通过」

- 根因：面板新建/AI 拆出的节点都带 `issues: []`，而校验器把「非 exec 节点上有 issues 字段」判成错误，
  空数组也拦 → 整卡 422；节点只活在面板内存里，重载后消失（也就是之前「找不到节点：…」的来源）
- 校验器：只有 issues **非空**且节点不是 exec 才报错（兼容旧面板与旧卡片）
- 面板：新建目标不再带 issues；写入失败时把具体校验错误带进提示（不再只说「校验未通过」）
- 验证：单测 3 项 + PUT 集成 2 项 + Playwright 端到端 6 项全过（隔离 fixture，未碰真实卡片）

## 0.6.9 — 「生成」按钮替代「据此填充」：按标题补齐空字段

- 移除字段行里的「据此填充」；详情面板标题/路径右侧改为一个「生成 N 项」按钮，一次补齐该节点所有空字段
- 规则：**标题是唯一必需项**——有标题就能生成其余空字段；标题为空或占位（`新目标（待命名）`）时按钮禁用并提示先写标题
- host：补全字段按节点类型计算（loop: 目标/场景流程/约束/验收；goal: 约束/验收；idea: 方案；exec: 验证），
  prompt 按节点类型给上下文；节点在磁盘上不存在时返回 `409 + code=NODE_NOT_FOUND`
- 面板：遇到 `NODE_NOT_FOUND` 自动刷新卡片并提示重试，不再只弹「找不到节点」
- 修复 `isBlankTitle`：把 `新目标（待命名）` 这类占位标题也算作空标题
- 验证：`/api/fill` 字段计算 5 项断言通过；Playwright 按钮交互 7 项断言通过

## 0.6.8 — AI 拆目标结果不再丢（切走 / 重开后可恢复）

- 根因：预览结果只存在面板内存；切到别处或重开时 iframe 卸载，轮询循环终止，
  会话在宿主侧跑完了却没人接住结果
- host：`taskId=split-goals` 的会话结束后，结果落盘到
  `~/.dsh/rotation/splits/<file>__<node>.json`；新增 `GET /api/splits?file=`、
  `DELETE /api/splits?file=&nodeId=`
- 面板：打开时提示「N 条 AI 拆解结果待确认」；点「+ 目标」→「AI 拆出目标」优先恢复草稿
  （不再重复烧一次会话），预览里多一个「重新生成」；确认写入后自动清掉草稿
- 验证：dev-host 上跑完后落盘/列出/删除 3 项通过；Playwright 恢复流程 7 项断言通过

## 0.6.7 — 修复嵌入 DSH 主区时的布局塌陷

- 根因：工具栏末尾那条长说明（`#toolbar-hint`）是可压缩的 flex 项，在 DSH 主区 iframe
  （约 920px 宽）里被压到 35px，文字逐字竖排，把工具栏撑到 **253px 高**，树区被推到下半屏
- 修复：工具栏内 `.hint` 一律单行 + 省略号截断（不再逐字换行）；嵌入模式直接隐藏这条长说明
- 验证：Playwright 在真实 iframe（920×700）复现，修复后工具栏 253px → 33px、
  首个泳道 y=355 → 135；非嵌入 1280/1500 宽下工具栏单行、无横向溢出

## 0.6.6 — 字段字数上限 200 → 300

- 长文本字段（闭环目标 / 落地场景流程 / 约束 / 验收）上限放宽到 **300 字**
- 同步五处限制：填充 prompt 的硬性约束、host 落盘截断（`FIELD_MAX`）、
  校验器超限警告阈值、面板大编辑器计数器、AI 拆目标 prompt 的验收字数
- 标题仍单独限长（规范建议 ≤60 字；「据此填充」时截到 40 字），避免标题撑破卡片布局

## 0.6.5 — 改名「轮转闭环树」+ 刷新真实拉取

- 插件显示名 闭环树 → **轮转闭环树**：左栏入口、面板标题、浏览器标签、文档与市场描述同步
  （包名 `dsh-looptree-dashboard`、路由 `/rotation`、插件 id 均未变）
- 顶部「刷新」按钮改为**真的重新拉取**：`GET /api/cards` 重载项目 + 刷新服务/会话状态，
  提示改为「已刷新 · N 个项目」；失败时提示「刷新失败：连不上本地服务」
  （旧版只重绘内存，提示还写着「原型：数据仍是 mock」）

## 0.6.4 — 字段对齐与字数收敛

- 详情卡标签列固定 74px 宽、不换行、顶部对齐：闭环目标 / 落地场景流程 / 约束 / 验收 现在左对齐成一列
- 工具栏改为单行 + 横向滚动，窄窗口不再把按钮拆成两行
- 每个字段收敛到 **≤200 字**；落地场景流程 **3–5 步**、约束 **3–5 条**、验收 **3–5 条**
  - 填充 prompt 里写成硬性限制
  - host 落盘前按上限截断（优先在句号/分号处断，避免半句话）
  - 校验器对 >200 字给警告（不阻断，手写的长文也能存）
  - 大编辑器底部显示实时计数「N / 200 字」，超限变红
- 实测：全空卡片一次填充得到 目标 51 字 / 流程 3 步 163 字 / 约束 5 条 114 字 / 验收 4 条 120 字

## 0.6.3 — 闭环目标升为第一位

- 「意图·预期」改名「**闭环目标**」，成为闭环卡片的第一字段；「落地场景流程」第二位
- 「据此填充」纳入闭环目标：空白时一句话写清「做完之后能稳定做到什么」，写结果不写手段；
  若已有场景流程，两者必须一致
- 填充顺序：标题 → 闭环目标 → 落地场景流程 → 约束 → 验收
- 模板 / rotation-card-spec.md 同步字段顺序与表述
- 实测：字段顺序「闭环目标 / 落地场景流程 / 约束 / 验收」；目标与流程都空时，一次填充产出
  可判定的目标 + 5 步流程

## 0.6.2 — 落地场景流程为主字段

- `scenario` 改名「落地场景流程」，并提到闭环字段的**第一位**（它是意图的延展，也是最重要的预期）
- 卡片 chip 文案改为「流程 N 步」
- 「据此填充」顺序改为：标题 → 落地场景流程 → 约束 → 验收
- 生成约束与验收时**以场景流程为唯一依据**：验收每条对应流程的某一步、总验收写成「几步全过即达成」；
  约束从流程的边界与前提里来；如果流程缺关键信息，先按最合理方式补齐再据此推导
- 模板与 rotation-card-spec.md 同步改名与顺序
- 实测：卡片字段顺序「落地场景流程 / 意图·预期 / 约束 / 验收」；真实会话产出的验收逐条写着
  「对应流程第 N 步（…）」；chip 显示「流程 4 步」

## 0.6.1 — 场景闭环验证

- 闭环卡片新增 `scenario`（场景闭环验证）：写「闭环真正跑通后，用户从头到尾能走通的完整操作流程」
- 三步式结构：每步「操作 / 预期 / 体验」三行，编号 1)–N)，3–6 步；编辑器里是普通文本，改完即存
- 卡片增加计数 chip「场景 N 步」（按编号数步骤），详情卡里按字段编辑
- 「据此填充」纳入这一项：只对闭环、只在空着时补；prompt 里给出固定的三步式骨架与写法要求
- 校验器：`scenario` 必须是字符串；非闭环节点写了只给警告（会被忽略）
- 模板 `templates/card.rotation.json` 与 `rotation-card-spec.md` 补示例
- 实测：真实会话为测试卡片生成 3–5 步的场景（每步含操作/预期/体验），写盘成功；卡片 chip 生效

## 0.6.0 — 改名「闭环树」

- 插件显示名与包名统一：`闭环树` / `dsh-looptree-dashboard`（原名 `dsh-rotation-dashboard`）
- 左栏图标换成**从左到右展开的树**（根在左、两根分叉到右侧子节点），与「树形收敛」一致
- 面板标题、副标题、README / INSTALL / docs 全部同步新名字
- 迁移：profile 里旧键 `dsh-rotation-dashboard` 需移除后再装新的（link 路径不变）

## 0.5.2 — 跨平台开发环境

- `validate:samples`、`preflight` 改成纯 node 脚本，Windows 上无需 bash
- 会话全文解压失败时给出安装 `zstd` 的明确提示（macOS/Windows/Linux 各自的命令）
- 新增 `docs/dev-setup.md`：本地/远程环境分层、Windows 开发 SOP、平台差异清单、
  从零重建流程、发布流程与检查清单

## 0.5.4 — 分层关闭 + 编辑器改版

- 修：关字段编辑器的那一下点击会继续穿透，把详情卡也一起关掉。
  现在用 `suppressDocClick` 标记吞掉这一次点击：**一次点击只关一层**
  （编辑器 → 详情卡 → 再点才轮到卡片）
- 编辑器改版：顶部「编辑字段」kicker + 字段名 + 节点上下文（闭环 · 标题）、右上 × 关闭、
  底部提示与「取消 / 完成」按钮、遮罩加深、圆角 14px、阴影分层、输入区带底色与聚焦描边

## 0.5.3 — 字段编辑弹出大编辑区

- 点详情卡里的字段不再就地变成小文本框，而是弹出**居中大编辑器**
  （宽 min(720px, 92vw)、高 min(46vh, 420px)，可拖高），适合编辑长验收/约束
- 点编辑器外面（遮罩）→ 保存并关闭，**详情卡保持打开**；再点卡片外面才关卡片
- ⌘/Ctrl+Enter 保存，Esc 取消；`#field-pop[hidden]` 补 display:none（否则透明度为 0 仍拦点击）
- 详情卡不再贴模型原始 JSON（字段已在上面），改为一行「模型已返回 N 字，点查看会话」
- 新增「在 DSH 打开」：面板 postMessage → client 半 `uiWorkspace.openSession(sessionId)`，
  直接切到 DSH 里那条会话（实测：iframe 关闭、主区显示该会话全文）
- 「最后」一行补 brief（工具调用/模型回复/回合结束），不再显示 undefined；字段标签不换行

## 0.5.2 — 节点卡片可读性

- 卡片不再直接铺长文本：`意图/验收/方案/验证` 压成**一句摘要**（首句，超 42 字省略），
  单行省略号 + 悬停看全文
- 增加计数 chip：`N 目标 / N 构思 / N 执行 / 验收 N 项`（自动识别 A. 1) - 这类编号）
- 标题最多两行（原本就是 clamp，保持），长内容撑高卡片的问题随之消失

## 0.5.1 — 据此填充移到 host，关面板也不丢

- 「据此填充」从面板内轮询改为 **host 侧执行**：`POST /api/fill` 起会话，
  `onFinish` 里统一解析 JSON 并写卡片；面板关掉、刷新、切走都不影响结果
- 只要还有任一空白（标题占位 / 约束 / 验收）按钮就可点，每次只补缺的那些
- prompt 换成「项目背景 + 质量要求」：给项目目录、意图、已有目标，要求先读
  仓库再作答；验收要可判定（命令/退出码/轮数），约束要落到数字
- 面板发起后后台盯一眼状态，完成后自动重载卡片

## 0.5.0 — 会话直接进 DSH 侧栏

- host 声明 `workspaceRegistry` 服务；会话创建后立刻
  `workspaceRegistry.resolveByPath(cwd).attachSession(sessionId)`，
  于是「轮转」发起的会话**从一开始就是 DSH 里的普通会话**（侧栏可见、可点开续聊），
  不再是事后追加
- 会话头未落盘时自动重试一次；失败只记警告，不影响本轮运行
- 实测：`/api/run` 跑出的 session-253b00d9… 出现在 english-shadow 工作区的
  `sessionIds` 首位，`/api/session` 能读到完整 4 条事件

## 0.4.1 — 会话全文可见 + 标题自动补

- 会话区新增「查看会话」：host 直接读 DSH 落盘的
  `~/.dsh/sessions/<workspace>/<session>/session.v4.jsonl.zstd`，按事件还原
  用户 / 模型 / 工具调用 / 工具结果 / 回合结束，面板里以弹窗全文展示
- 新增「最近会话」：列出该项目工作区下最近 20 条会话（按时间倒序）随时点开
- 「据此填充」现在也会补标题：空标题或占位名（待命名闭环 / 未命名…）→ 让模型起名并写回
- 校验：`缺少 title` 也纳入宽松模式（草稿可落盘）
- 多帧 zstd 兼容：node 只解第一帧时自动改用 `zstd -dc` 兜底

## 0.4.0 — 闭环/目标字段迭代

- 字段改名：`意图` → `意图·预期`
- 新增 `constraints`（约束）字段，闭环与目标各有；渲染在「验收」上方
- 就地展开编辑：字段平时两行省略，点击变成大编辑区（可拖高），
  **失焦自动保存**，⌘/Ctrl+Enter 立即保存，Esc 放弃；去掉「保存 / 取消」按钮
- 「据此填充」：闭环/目标行右侧按钮，按「意图」调模型补齐缺失字段（验收 / 约束），
  解析 JSON 后回填并落盘；无缺失项时按钮置灰
- 写入改为**宽松校验**：缺验收/验证/证据只给警告（`allowIncomplete`），
  允许边填边存，不再因为「另一个字段还空着」而 422 丢编辑

## 0.3.3 — 修工作区路径

- 修：`DSH_HOME` 缺省时直接用了 home 目录，拼出 `/Users/<user>/storages/workspace.json`（ENOENT）
- 现在缺省拼 `~/.dsh`，且兼容 `DSH_HOME` 指向 `~/.dsh` 或它的父目录；文件不存在时再回退到 `~/.dsh/storages/workspace.json`
- 实测：端点返回 15 个工作区，弹窗下拉 15 项，无「读取失败」提示

## 0.3.2 — 只列未登记的工作区

- `/rotation/api/workspaces` 过滤掉已登记进轮转的目录，并返回 `total` / `registeredCount`
- 添加项目弹窗去掉目录输入与「选择…」，只剩「工作区下拉 + 名称」
- 没有可选项时给出明确原因（端点未加载 / 全部已登记），并提示先去 DSH 添加工作区
- 实测：15 → 登记 1 个后剩 14；重复登记返回 409；弹窗无 picker/目录行

## 0.3.1 — 添加项目时直接选 DSH 工作区

- 添加项目改为**下拉选 DSH 已有工作区**（读 `~/.dsh/storages/workspace.json` 的
  `tables.workspaces`，返回 title + path），最后一项是「手动输入 / 选择其它目录…」
- 选中工作区后名称自动带出工作区标题；同一目录重复登记返回 409
- 新增 `GET /rotation/api/workspaces`；原来的原生目录选择保留为手动模式的备选
- 修 `.detail-row[hidden]` 被 `display:flex` 覆盖导致手动行一直显示

## 0.3.0 — 添加项目可直接选目录

- 添加项目弹窗新增「选择…」：优先用宿主自带的 `__DSH_DIRECTORY_PICKER__`（桌面端），
  否则调用 host 的 `POST /rotation/api/pick-directory`（macOS `osascript choose folder`）
- 目录输入框接 `<datalist>`：已在轮转里的项目目录自动成为下拉建议
- 实测：弹窗结构、按钮与 datalist 均存在；独立面板下 GET 端点返回 501（仅接受 POST）

## 0.2.9 — 桌面外壳真正连上

- 根因：boot 里用 `location.protocol.startsWith('http')` 作为「能不能调 API」的判据，
  桌面外壳的 iframe 是 `dsh-app:`，于是**数据请求根本没发**（诊断里探测 200 但面板仍显示未连接）
- 三处守卫（读 cards / 读 run-config / 写卡片）统一改成 `API_BASE` 是否存在：
  探测成功后的绝对地址同样能读写

## 0.2.8 — 连接诊断

- 连不上保存服务时，状态行可点击 → 弹出诊断面板：页面/协议/origin、注入的候选与版本、
  每个候选的探测结果（状态码或错误名）、父窗口 URL 与 `__` 全局
- 修：0.2.3 里那句离线提示的替换静默失败，界面一直显示旧文案（也掩盖了点击入口）

## 0.2.7 — 私有网络预检

- API 的 CORS 响应补 `Access-Control-Allow-Private-Network: true`：
  桌面外壳（`dsh-app://`）跨源访问 `127.0.0.1` 时，Chromium 的 PNA 预检可能拦下请求

## 0.2.6 — 版本标签真的生效

- 0.2.5 只注入了 `__ROTATION_VERSION__`，但面板侧消费代码的目标串不匹配（静默没插进去），
  标签仍显示「原型 v0.3」；本次把消费代码插到稳定锚点，副标题与 `<title>` 都显示真实版本

## 0.2.5 — 版本号显示

- host 半注入 `window.__ROTATION_VERSION__`，面板顶部副标题从「原型 v0.3」改为真实插件版本
  （之前容易误读成「还是原型」）

## 0.2.4 — 候选 API 地址探测

- host 半在 index.html 注入**候选** API 地址（Host 头 / 探测到的监听端口 / 相对路径），
  面板在非 http 协议下逐个探 `/health`，第一个通的就用
- 服务端口探测：`ctx.webServer.port|listeningPort|address()|server.address()` 与 `--port` 参数
- `/health` 增加 `server` 段（port / argvPort / 可用键），便于排查桌面端地址问题

## 0.2.3 — 主题跟随 + 桌面端 API 地址

- **主题跟随 DSH**：client 半读宿主 `html[data-theme]`（并观察变化 + 系统偏好），
  通过 `?theme=` 与 `postMessage` 同步给面板；面板首屏即按宿主主题渲染
- 修：空注册表时 boot 跳过 render，导致主题停在默认 dark（嵌入浅色 DSH 里发黑）
- 修：`updateKpis`/`render` 在空项目列表下抛错（`Cannot read properties of undefined`）
- **桌面端 API 地址**：host 半把 `http://<Host>/rotation/api` 注入到 index.html
  （`window.__ROTATION_API_ABS__`），面板在非 http(s) 协议下优先用它；API 加 CORS
  与 OPTIONS 预检，解决 `dsh-app://app` 里相对路径到不了 HTTP 服务的问题
- 注入值做 `</script>` 转义，防 Host 头注入

## 0.2.2 — 去掉浮标

- 移除右下角「轮转」浮标（DOM 注入、弹窗兜底、激活隐藏逻辑一并删除）
- 唯一入口 = 左栏「闭环轮转」；独立 URL 打开时仍有「← 返回 DSH」
- 真机验证：`#dsh-rotation-launcher` 不存在、激活标记仍在、侧边栏点击后 iframe 正常、零报错

## 0.2.1 — 侧边栏入口

- **侧边栏条目**：`sidebar.panellist` 注册「闭环轮转」（在「插件 / 自动化任务」之后），
  点击在主区以 iframe 打开面板（`main` 槽，key=`rotation`）
- 嵌入模式：iframe 内隐藏「← 返回 DSH」，工具栏改单行紧凑并可横向滚动
- 面板激活时隐藏右下角浮标「轮转」，避免两个入口重复
- 启动器改为优先 `ctx.layout.selectPanel('rotation')`（应用内切换），失败再退回 URL
- 「← 返回 DSH」在有/无历史时都能回到 DSH 根路径；连不上保存服务时状态行可点击重载

## 0.2.0 — 真机可用

从「原型 + 本地服务」变成「装进 DSH 的插件」，并在真实 DSH 进程里逐项验证。

### 新增
- **插件形态**：`package.json` 的 `dsh.bundle.patch` + `cordis.patch.yml` 自动挂载；`lib/client.js` 走 `__ModuleLoader__`
- **host 路由** `/rotation/*`：面板静态资源 + `/api/health|projects|cards|run*|services*`
- **数据层**：注册表 `~/.dsh/rotation/registry.json` + 卡片 `<workspace>/.dsh/rotation.json`；写入走 validate → `.bak` → tmp+rename
- **节点会话**：`ctx.agents.create` + `agent.followup` + `ctx.on('session/event')`，结果写回卡片 `session` 字段
- **项目服务**：探活 / 一键拉起 / 停止 / 日志预览
- **项目移除**：`DELETE /api/projects/<id>` + 泳道悬停 ✕（不删项目文件）
- **入口**：DSH 右下角常驻「轮转」按钮（右栏 tab 在 0.2.1-rc.3 不渲染，已放弃）
- **provider/model 钉死**：注册项目时可指定，便于把项目钉到网关路由
- **工程化**：`npm run preflight`（lint / client 契约 / 会话状态机 / 样例 / tarball 五段）、`scripts/real-plugin-check.sh`（一次性 profile 真机验证）、`scripts/migrate-samples.mjs`、`scripts/check-install.mjs`
- **文档**：`docs/architecture.md`、`INSTALL.md`（安装 / 验证 / 升级 / 回滚 / 网关 patch）

### 修复（都是真机才暴露的）
- client bundle 的 `id` 必须是**包名**，否则 `web boot: 1 entry did not activate`
- client 必须导出 `inject = ['slots']`
- host 必须在 `inject` 里声明 `agents` / `agentDefaultModel`，否则 `/api/run` 500
- `turn/end` 要透传 `reason.error.message`，否则卡片只显示「turn 结束原因：error」
- 中文项目名派生 id 会撞 `ID_RE`，改为退回 `project-<随机>`
- 同版本 `file:` 包重装是空操作（pnpm 缓存），升级必须 `remove` + `add`
- 空注册表曾退回样例数据，导致看不到空状态引导
- `[hidden]` 被 `display:flex` 覆盖，空状态与矩阵同时出现
- 后台标签页不刷新运行状态
- preflight 的 mock 会写脏真实注册表

### 真机验证记录
- host 三路由 200；client 半进 boot 清单并零错误激活
- 服务链路（真机）：探活 `down` → 拉起 `up pid=…` → 停止 `down`，5822 端口释放
- `npm run check` 在真机实例上三项全绿
- 面板在真实浏览器里：空状态 → 注册项目 → 泳道渲染 → 数据源可写回
- 真实会话：`POST /api/run` → `assistant/message "OK"` → `turn/end completed` → 卡片 `session.result = "OK"`

## 0.1.0 — 原型
静态面板（`index.html`）：泳道视图、详情卡、结构化 prompt、14 天趋势、健康度评分、服务探活、会话状态点、已关闭节点折叠。
