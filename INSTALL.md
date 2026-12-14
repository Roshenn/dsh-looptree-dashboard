# 安装、更新与验证

> **一句话**：常规安装走 **npm registry 的 `latest`**（插件页或 `dsh plugin add`），不要求本机有
> 仓库副本；GitHub 浮动 spec `#semver:*` 是等价备选，永远解析到最新 tag；link 安装只留给本机开发。
> 三种方式都不要 `.tgz`。

## 一、常规安装（不依赖本机仓库）

本包已发布到 npm。插件页（桌面端 **Plugins → Add plugin**）或命令行装 `latest`：

```text
dsh-looptree-dashboard@latest
```

```bash
# 有可用 dsh CLI 的 profile（web / headless；desktop 由桌面端外壳管理，用插件页）
dsh plugin --profile <profile> add dsh-looptree-dashboard@latest
```

想从 GitHub 装，就用浮动 tag spec——pnpm 会解析到最高的 release tag，发新版本不用改这一行：

```text
github:Roshenn/dsh-looptree-dashboard#semver:*
```

```bash
dsh plugin --profile <profile> add "github:Roshenn/dsh-looptree-dashboard#semver:*"
```

装完重启 DSH：host 半在启动时挂载，`/rotation/api/*` 与 `/rotation/app/` 才会出现。
`engines.dsh` 在安装时校验（`>=0.2.1-rc.3 <0.4.0-0`，0.4 及以后会被拒绝）。

`<profile>` 用哪个：`dsh web` → `web`；桌面端 → 插件页，或桌面端自带的 `dsh` 命令 + `desktop`。
npm 安装的 `dsh` 不能管理 `desktop` profile。

## 二、更新

registry spec 会出现应用内 **Update** 按钮（Plugin Manager 去 npm 查新版本）；也可以直接重装：

```bash
dsh plugin --profile <profile> add dsh-looptree-dashboard@latest
```

GitHub 浮动 spec（`github:Roshenn/dsh-looptree-dashboard#semver:*`）每次重装都会解析到最新 tag，
命令永远不用改。**别再写死 `#vX.Y.Z`**：文档和安装命令会随版本过期，用户只能装到旧版。

## 三、本机开发安装（link）

**只用于一次性验证 profile**：日常 profile 装 §一 的 registry spec，不要把 link 挂进它。
本机开发副本统一放在 `~/.dsh/_dsh-plugin-dev-repo/dsh-looptree-dashboard`，验证 profile 用软链指向它：

```bash
grep looptree ~/.dsh/profiles/desktop/package.json
#   "dsh-looptree-dashboard": "link:../../_dsh-plugin-dev-repo/dsh-looptree-dashboard"
ls -l ~/.dsh/profiles/desktop/node_modules/dsh-looptree-dashboard
#   -> ../../../_dsh-plugin-dev-repo/dsh-looptree-dashboard
```

开发副本只做暂存区：改完、提交、推送、发版，再按 §二 把已安装的那份换成新版本。

更新步骤（只对 link 安装成立）：

1. **改代码**（或 `git pull` 拉另一台机器的提交）。
2. **面板改（`web/`）**：刷新 `/rotation/app/`。host 每个请求都从磁盘读 `web/index.html`，不缓存。
3. **host 改（`lib/`）**：重启 DSH。已加载的模块不会热更。

改没改对，用 health 确认（端口 = DSH 网页端口，看 GUI 地址栏）：

```bash
curl -s http://127.0.0.1:<端口>/rotation/api/health
# 期望：{"ok":true,"name":"dsh-looptree-dashboard","version":"x.y.z",...}
```

`version` 是**模块加载时读一次**的（`lib/index.js` 的 `VERSION`），改了版本号必须重启才变；
面板已刷新到新行为、health 还是旧版本号，属于正常现象。

**不要做什么**：不要为了更新去 `npm pack`，也不要往市场里装 `.tgz`——那会把 `link:` 换成一份
复制品，之后每版都得重装。

## 四、验证清单（按顺序做，任一步失败就停）

```bash
# 1) 插件是否挂上
curl -s http://127.0.0.1:<端口>/rotation/api/health
#    期望：{"ok":true,"name":"dsh-looptree-dashboard","version":"x.y.z",...}

# 2) 面板是否可打开
open http://127.0.0.1:<端口>/rotation/app/

# 3) 入口：左栏应出现「轮转里程碑树」（在「插件 / 自动化任务」之后）
#    点它 → 主区打开面板；也可以直接访问上面的 URL
#    以 URL 为准；client 半是否激活可看 document.documentElement.dataset.dshRotation

# 4) 注册第一个真实项目（把路径换成你自己的项目）
curl -s -X POST http://127.0.0.1:<端口>/rotation/api/projects \
  -H 'content-type: application/json' \
  -d '{"name":"词块","workspace":"<绝对路径>"}'

# 5) 面板里应出现该项目；改一个节点标题 → 刷新 → 改动仍在
cat <workspace>/.dsh/rotation.json | head -20
```

## 五、故障排查

| 现象 | 原因 / 处理 |
|---|---|
| `/rotation/api/health` 404 | 插件没挂上：确认 profile 的 `dsh.profile.bundles` 里有 `dsh-looptree-dashboard`，或插件页里已启用；重启 DSH |
| 安装时报 `incompatible-version` | 运行中的 DSH 不在 `engines.dsh` 范围内（`>=0.2.1-rc.3 <0.4.0-0`）：升级 DSH 或改插件版本 |
| 改了代码没生效（面板没变） | 面板改动要刷新页面；`web/index.html` 每次请求读盘，但浏览器可能缓存 HTML，硬刷新一次 |
| 改了 `lib/` 没生效 | host 半在进程内存里，必须重启 DSH；health 的 `version` 也会跟着变 |
| 406/502 / 路由冲突 | 有别的插件也注册了 `/rotation` 前缀；在 `cordis.patch.yml` 里改 `config.basePath` |
| 打开面板是空白且控制台有 404 | 面板静态资源缺失：确认 `package.json` 的 `files` 里有 `web`（`npm run preflight` 会验） |
| 发起会话 503「会话服务不可用」 | DSH 版本缺少 `ctx.agents`；确认 `dsh --version` 与 `package.json` 的 `engines.dsh` 匹配 |
| 一键拉起无反应 | 服务的 `cwd` 不存在或缺 `start` 命令；看卡片 `services` 配置 |
| 发起会话失败：`Authentication Fails … invalid` | 宿主默认 provider 的 key 无效。要么在 GUI 里换可用凭据，要么注册项目时用 `provider`/`model` 把它钉到网关路由 |
| 会话失败：`cannot get property "agents" without inject` | 插件版本过旧（< 0.2.0），升级插件（§二） |

## 六、真机联调（不进你的日常 profile）

`scripts/real-plugin-check.sh` 会把 web profile 复制成一次性的 `rotationtest`，把**本仓库目录**
以 link 方式装进去，起在 64600 端口——在真实 DSH 进程里验证，不碰日常 profile：

```bash
./scripts/real-plugin-check.sh install   # 复制 profile + link 本仓库（约 400MB 副本）
./scripts/real-plugin-check.sh boot      # 起在 :64600，打印带 token 的 URL
./scripts/real-plugin-check.sh probe     # health / app / cards 三个 200
./scripts/real-plugin-check.sh stop
./scripts/real-plugin-check.sh clean     # 删掉一次性 profile
```

## 七、回滚

```bash
# 常规安装：插件页 Remove；或
dsh plugin --profile <profile> remove dsh-looptree-dashboard

# link 安装：摘掉软链、依赖条目与 bundles 里的包名，重启 DSH
```

数据不受影响：卡片都在各项目 `.dsh/rotation.json`，注册表在 `~/.dsh/rotation/`。

## 让会话真正跑起来：provider 指向网关

DSH 默认的 `deepseek-official` 直连厂商（本机铁律要求走网关）。在 profile 的 patch 层改 baseURL 即可：

```yaml
# ~/.dsh/profiles/<profile>/cordis.patch.yml（先备份）
- id: llm-deepseek
  config:
    baseURL: http://llm.riverbegin.cn/v1
```

改完重启 DSH；然后从卡片发起会话，成功时卡片上 `session.result` 会有模型回复。
验证过的最小流程：`POST /rotation/api/run`（prompt「只回复 OK」）→ 约 5 秒 →
`status: done, result: "OK"`。

不想改全局 provider，也可以给单个项目钉路由：
`POST /rotation/api/projects {"name":"x","workspace":"/w","provider":"<provider>","model":"<model>"}`。
