<div align="center">

# 🔭 dsh-runner-watcher · 自托管 Runner 观测镜

**给 [DeepSeek Harness](https://github.com/deepseek-ai) 装上 GitHub Actions self-hosted runner 的观测镜：runner 自己导入或让自动发现按身份关联，然后用 RPS 四维评分看清「这台 runner 到底跑得怎么样」，并在可交互的趋势图上追踪它的变化。**

[![dsh-plugin](https://img.shields.io/badge/dsh-plugin-4d6bfe)](https://github.com/topics/dsh-plugin)
[![npm](https://img.shields.io/npm/v/dsh-runner-watcher)](https://www.npmjs.com/package/dsh-runner-watcher)
[![CI](https://github.com/meyaomiao/dsh-runner-watcher/actions/workflows/ci.yml/badge.svg)](https://github.com/meyaomiao/dsh-runner-watcher/actions/workflows/ci.yml)
[![license](https://img.shields.io/badge/license-MIT-green)](./LICENSE)
![node](https://img.shields.io/badge/node-%E2%89%A522-blue)
![deps](https://img.shields.io/badge/dependencies-0-brightgreen)

*零运行时依赖：`lib/` 直接提供 Node 后端与已构建的侧栏客户端 bundle，单测 + 端到端冒烟全绿才发版。*

**0.2.x**：原生右侧栏监视面板（对齐 RunnerGuard 实时监控体验）+ ETag 304 零配额 GitHub 实时同步 + 离线防抖告警 + RPS 评分与洞察图表 + 交互式看板。

</div>

## 🤝 合作伙伴：米云

<a href="https://momotoken.win"><img src="docs/assets/miyun-banner.png" alt="米云 MIYUN · 多模型 AI API 聚合平台 momotoken.win" width="760"></a>

**[米云 MIYUN](https://momotoken.win)** —— 多模型 AI API 聚合平台：稳定不降智，模型上线快又多；统一 API 接入、按量使用、余额集中管理。

## ⭐ 欢迎点星收藏

如果 Runner Watcher 帮到了你，欢迎到 [GitHub 仓库](https://github.com/meyaomiao/dsh-runner-watcher) 点个 Star ⭐，让更多 DSH 用户看到它。问题与建议请提 Issue。

## 📋 兼容性

| 插件版本 | 状态 | 对应 DSH |
|---|---|---|
| **0.2.x**（当前主线） | ✅ | **DSH 0.2.1-rc.2 / 0.2.2-rc.5 / 0.2.3-alpha.4**（支持官方 `sidebarRightTabs` 右侧栏、`auth: 'required'` + `PeerScope` 校验及回环隔离；兼容 `0.1.5+` 与 `betterSidebar`） |

Node **≥ 22.19**（CI 在 22 / 24 上跑）。

### 核心升级亮点

- **原生 DSH 右侧栏监视器（RunnerGuard 能力全对齐）**：
  - **动态标签页徽标**：右侧栏标签页标题实时显示 `Runner 10/10 ▶2` 与语义状态圆点（绿全部在线 / 蓝运行中 / 橙部分离线 / 红全部离线）。
  - **顶栏状态头与快捷控制**：状态摘要、账户与 GitHub API 剩余配额、立即刷新、全量重扫仓库、按主机 / 按仓库分组切换（`localStorage` 持久化）、离线/恢复通知开关（连续 2 次离线防抖 + 浏览器通知与站内吐司）。
  - **独立置顶进行中 / 排队中任务区**：同时覆盖自托管与 GitHub 托管任务，展示加权进度条 `(已完成 + 进行中×0.45) / 总步骤`、实时耗时、可展开步骤状态与单步耗时，以及直达 GitHub 日志链接。
  - **分组 Runner 卡片 + 跨仓库最近任务（Recent Runs）+ RPS 洞察**：按主机或仓库分组，自动剥离内置标签展示自定义标签与精简名，支持展开查看四维 RPS、日趋势/热力图/慢步骤洞察、SSH/cgroup 内存与 CPU 指标，以及「Runner 管理页 / 仓库 Actions」快捷入口与内嵌全量 HTML 看板。
- **ETag 304 实时 GitHub 同步**：直连 GitHub REST API（并发上限 4，120 条有界 ETag 缓存命中 304 零配额消耗），自动解析 `config.githubToken` → `GITHUB_TOKEN` → `GH_TOKEN` → `gh auth token`（401 自动刷新重试），活跃时 15s / 空闲时 60s 动态轮询；无 Token 时静默降级为纯本地/SSH 探针模式。
- **远端 Windows+WSL 隧道 & 近实时探针**：`ssh` 支持 `wslDistro`；单次 RTT 批量探针 `livestatus` 支持 macOS/launchd 进程回退与 `busy → idle` 自动采集入库。
- **DSH 0.2.3 安全加固**：全部路由声明 `auth: 'required'`，严格校验回环来源（非回环 403）与 DSH `0.2.3-alpha.2+` `PeerScope`（过期 401、非 owner 403、畸形 503），同时无缝兼容 `0.2.1` / `0.2.2` 回环请求。

## ✨ 截图速览

<p align="center">
  <img src="docs/screenshots/dashboard.png" width="860" alt="Runner Watcher 看板：滚动 RPS 趋势 + 注册表 + 任务明细">
</p>

趋势图支持**准星吸附**与**悬浮查看四维明细**；图例可切换综合 RPS / 可靠 / 速度 / 效率 / 稳定 / 当次任务分，还能单独打开每台 runner 自己的曲线。

## 🚀 核心能力

### 🧩 两种接入方式（与旧脚本最大的不同）

runner 是一份注册表，两种方式随你选，也可以混用。

**方式一 · 自己导入** —— 指哪打哪，给一个安装目录（含 `.runner` 的那一层）：

```bash
dsh-runner-watcher add --kind wsl   --distro Ubuntu --path /opt/actions-runner
dsh-runner-watcher add --kind local --path /opt/actions-runner
dsh-runner-watcher add --kind ssh   --host build-01 --user ci --path /home/ci/actions-runner
# Windows 主机：命令改道进它的 WSL 发行版执行（而不是落在 PowerShell 里）
dsh-runner-watcher add --kind ssh   --host win-pc --user ci --wsl-distro Ubuntu --path /opt/actions-runner
```

**方式二 · 自动发现 + 自动关联** —— 扫一遍主机，按身份接进注册表：

```bash
dsh-runner-watcher discover --transport wsl:Ubuntu           # 先看找到什么（落成 pending）
dsh-runner-watcher adopt                                     # 正式接入
dsh-runner-watcher discover --transport wsl:Ubuntu --adopt    # 或一步到位
dsh-runner-watcher discover                                   # 不指定：本机 + 所有 WSL 发行版 + 注册表已有主机
```

发现候选按可靠性排序：**systemd 单元**（自带 `WorkingDirectory`）→ **Windows 服务**（`PathName`）→ **约定路径扫描**。只有含可读 `.runner` 的目录才算候选。

### 🔗 关联是身份优先的

不靠路径去重，靠 GitHub 侧身份：

| 关联键 | 优先级 | 说明 |
|---|---|---|
| `agentId` | 最高 | GitHub 分配，重装、换目录后依然是同一台 |
| `githubUrl` + `agentName` | 次之 | 手工登记的条目通常只有这两个字段 |
| `transport` + 安装路径 | 兜底 | 连 `.runner` 都读不到时才会用到 |

因此：runner 换安装目录 → **更新**原条目；先按路径登记、后来读到 `.runner` → **原地升级**；主机这次没应答（WSL 没起、SSH 不通）→ 保留上次状态，**不误标 missing**；两个条目指向同一 agent → 明确报 `WARNING duplicate agent`，不悄悄合并。发现不到的已登记 runner 标 `missing`，但**条目与历史都保留**，下次扫到自动恢复。

### 📊 RPS 评分：回答「跑得好不好」

`difficulty` 只描述这次的活有多重，刻意不进任何评分。RPS（Runner Performance Score，0–100）是四维加权：

| 维度 | 权重 | 0–100 含义 |
|---|---|---|
| 可靠 reliability | 40% | 成功率。失败 0，取消/跳过 35，成功 100 |
| 速度 speed | 25% | 相对**同名任务**历史中位耗时。中位 = 50，快一倍 ≈ 90，慢一倍 ≈ 10 |
| 效率 efficiency | 20% | 子进程忙碌比 + 相对速度 + 成功奖励 |
| 稳定 stability | 15% | 日志错误行、失败步骤、非 0 退出码越少越高 |

等级 **S** ≥90 / **A** ≥80 / **B** ≥70 / **C** ≥60 / **D** ≥50 / **F** <50。单次任务另有 `job_score`（权重 35/25/20/20）。缺维度时权重自动重新归一化，所以 worker 日志被轮转也能评分，只是证据更少。

> **为什么速度用「相对同名任务中位」而不是绝对秒数**：`Verify and package` 天然要几分钟，`Detect deploy targets` 只要十几秒。用绝对耗时会得出「谁跑得快谁就好」的错误结论；换成同名中位比值后，**同一工作流在不同 runner 上的表现才可比**。

### 📈 趋势图 = 滚动 RPS

横轴是任务完成时间，每个点 = 最近 N 次任务（默认 6）的综合分。所以曲线回答的是「最近这段时间这台 runner 表现如何」，而不是把三个不同量纲的指标硬叠在一张图上的伪趋势。

### 🔍 采集范围

| 传输 | 实时指标来源 | 任务来源 |
|---|---|---|
| `local` | 进程 + 目录体积 | `<dir>/_diag` |
| `wsl` | `systemctl show`（cgroup 内存/峰值/CPU/重启）+ `ps` | `<dir>/_diag` |
| `ssh` | 同上（远端 POSIX 命令） | `<dir>/_diag` |

`ssh` 传输可带 `wslDistro`（CLI `--wsl-distro`、工具 `wslDistro`、或 JSON spec）：目标为 Windows 主机时，命令经 `wsl.exe -d <发行版>` 以 base64 载荷在其 WSL 里执行——本机是 macOS/Linux 的 DSH 也能观测远端 Windows+WSL 的 runner。

采集按**整段路径**匹配进程——`/opt/actions-runner` 不会认领 `/opt/actions-runner-2` 的进程与 cgroup 内存。某台 runner 失败只记一条 `error`，不中断整轮。

### 🛠 DSH 工具

| 工具 | 作用 |
|---|---|
| `runner_watcher_status` | 实时状态：state、cgroup 内存/CPU、进程、`_work`、当前任务 |
| `runner_watcher_list` | 注册表：已登记 runner + 待确认候选 |
| `runner_watcher_add` | 手工导入一台 |
| `runner_watcher_remove` | 移出注册表（保留历史任务） |
| `runner_watcher_discover` | 扫描主机并按身份关联 |
| `runner_watcher_adopt` | 把 pending 候选正式接入 |
| `runner_watcher_collect` | 采集 + 入库 + 出分析 |
| `runner_watcher_analyze` | 只分析已存历史 |
| `runner_watcher_dashboard` | 渲染 HTML 看板并返回路径 |

Web 端在 `/dsh-runner-watcher` 提供交互式看板，另有 JSON 接口：`GET api/status`、`POST api/refresh`、`GET api/live`、`GET api/analyze`（支持 `?summary=1`）、`GET api/jobs`（支持 `?latest=1`）、`GET api/insights`、`GET api/registry`、`GET api/origin`。`webServer` 是**可选**依赖：headless profile 里插件照常装载并注册工具，只是不挂路由。

## 📦 安装

```bash
# 方式〇:npm 安装(推荐)
dsh plugin --profile web add dsh-runner-watcher

# 方式一:从 GitHub 直接装(dsh CLI,免 npm)
dsh plugin --profile web add github:meyaomiao/dsh-runner-watcher

# 方式二:克隆后本地挂载(零依赖,无需 install/build)
git clone https://github.com/meyaomiao/dsh-runner-watcher.git
cd dsh-runner-watcher && node scripts/smoke.mjs
dsh plugin --profile web add .
```

插件自带的 `cordis.patch.yml` 会把自己 insert 进插件树，**不需要手工改 patch**。安装后重启 `dsh web` 并硬刷新（Ctrl+F5），看板在 <http://127.0.0.1:3080/dsh-runner-watcher>。

装完先接一台 runner：

```bash
dsh-runner-watcher discover --adopt     # 或 add --kind ... --path ...
dsh-runner-watcher collect              # 采集 + 入库 + 出分析
dsh-runner-watcher dashboard --open
```

### 💻 独立 CLI

不装 DSH 也能用（cron、排障、首次试用）：

```bash
dsh-runner-watcher status                    # 实时状态
dsh-runner-watcher list                      # 注册表
dsh-runner-watcher analyze --hours 48 --json
dsh-runner-watcher dashboard --refresh 15 --open
dsh-runner-watcher serve --port 8790         # 只读看板
```

## 🗂 数据目录

默认 `<dsh home>/runner-watcher`（可用 `--data-dir` / `DSH_RUNNER_WATCHER_DIR` / 插件配置覆盖）。

| 文件 | 含义 |
|---|---|
| `runners.json` | 注册表：已登记 runner + pending 候选 |
| `jobs.jsonl` | 去重后的任务记录（含四维与难度） |
| `snapshots.jsonl` | 每次 collect 的资源快照（时间序列，只追加） |
| `last_state.json` | 最近一次完整状态（看板直接读它，翻页不触发采集） |
| `dashboard.html` | 生成的看板 |

## ⚙️ 配置

`cordis.patch.yml` 里的 `config:` 全部可选：

| 键 | 默认 | 含义 |
|---|---|---|
| `dataDir` | `<dsh home>/runner-watcher` | 状态目录 |
| `autoDiscover` | `true` | collect 前是否先扫一遍 |
| `autoAdopt` | `false` | 发现即接入，还是先落 pending |
| `windowHours` | `168` | 分析窗口 |
| `rollingWindow` | `6` | 一个 RPS 点覆盖多少次任务 |
| `refreshSeconds` | `0` | 看板自动刷新间隔，0 关闭（整页 meta refresh） |
| `liveIntervalSec` | `10` | 近实时 SSH/本地探针刷新间隔（秒），0 关闭；看板原地更新状态/内存/当前任务 |
| `autoCollectOnIdle` | `true` | 探针发现 runner `busy → idle`（任务结束）时自动采集入库 |
| `autoCollectCooldownSec` | `600` | 自动采集冷却（秒） |
| `skipWorkSize` | `false` | 跳过 `_work` 的 `du` 统计（超大容量缓存目录可开启） |
| `githubLive` | `true` | 检测到 GitHub Token / `gh` 登录时启用 ETag 304 实时云端状态、任务进度与离线告警；无 Token 时自动静默降级为纯本地/SSH 探针 |
| `pinnedRepos` | `[]` | 额外固定关注的 `owner/repo` 列表 |
| `hostGroupRules` | `[]` | 自定义主机分组规则 `[{ match, group }]` |

## 🔐 隐私与安全

- **本地/SSH 探针只读** `.runner`、`_diag`、进程与 systemd/cgroup 数据；**不读** `.credentials`。SSH 传输固定 `BatchMode=yes`，传进 shell 的路径一律单引号转义；超大日志自动首尾截断防止 OOM。
- **可选 GitHub 实时同步**：仅当本机配置了 `config.githubToken`、`GITHUB_TOKEN`、`GH_TOKEN` 或 `gh auth login` 时才以只读 GET 访问 `https://api.github.com`（ETag 304 省配额），无凭证时自动降级为纯本地/SSH 模式，绝不报错阻塞。
- **DSH 路由隔离**：所有 `/dsh-runner-watcher` 路由均声明 `auth: 'required'`，拒绝非回环来源，并在 DSH `0.2.3-alpha.2+` 下强制校验 `PeerScope`（`owner` 主体且会话未中止）。

## 🛠 开发

```bash
pnpm install            # 安装客户端构建与类型检查开发依赖（运行时仍为 0 依赖）
pnpm run build          # 构建 DSH 右侧栏客户端 bundle (src/ -> lib/client.js)
pnpm run typecheck      # TypeScript 类型检查
node --test             # 全量单测：解析 / 评分 / 注册表 / 实时同步 / 探针 / DSH 0.2.3 安全契约
node scripts/smoke.mjs  # 端到端冒烟
node lib/cli.js --help  # CLI 自检
```

运行时零依赖，后端 `lib/` 直接运行，右侧栏 UI 源码在 `src/` 并预编译输出到 `lib/client.js`：

```
src/
  client.ts           DSH 客户端入口（inject: ['slots']）
  mount.ts            官方 sidebarRightTabs + betterSidebar 挂载与动态标题徽标
  badge-store.ts      侧栏标题徽标实时状态订阅
  app.tsx             RunnerGuard 对齐的右侧栏监视面板 + 内嵌看板
  charts.tsx          轻量 SVG 趋势/热力图/步骤时间线组件
  styles.ts           侧栏样式（自适应 DSH 主题变量）
  types.ts            前端模型与分组/标题/耗时纯函数
lib/
  index.js            DSH 宿主插件入口（工具 + 可选安全 web 路由）
  client.js           预构建的 DSH 侧栏客户端 bundle
  cli.js              独立命令行
  core/
    paths.js          状态目录解析
    transport.js      local / wsl / ssh(+wslDistro) / docker 传输与有界日志读取
    registry.js       注册表 + 跨仓库身份关联
    discover.js       自动发现 + .runner 解析
    parse.js          Listener / Worker 日志解析
    score.js          RPS 评分模型
    store.js          JSONL 任务库（键去重）
    collect.js        快照采集（超时保护 dirSize）
    livestatus.js     单次 RTT 批量探针 + busy->idle 自动采集
    github-live.js    ETag 304 GitHub 实时同步、加权进度、2次离线防抖
    insights.js       侧栏图表预聚合
    analyze.js        聚合分析
    report.js         看板渲染
  dashboard.html.tpl  响应式自适应看板模板（本地时区 + 原地 live 更新）
```

改仓库前先读 [CONTRIBUTING.md](./CONTRIBUTING.md)。设计与取舍见 [docs/design.md](./docs/design.md)，评分细节见 [docs/scoring.md](./docs/scoring.md)，接入说明见 [docs/runners.md](./docs/runners.md)。

## License

[MIT](./LICENSE) © meyaomiao
