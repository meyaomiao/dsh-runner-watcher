# Changelog

本项目遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) 与 [语义化版本](https://semver.org/lang/zh-CN/)。

## [0.3.1] - 2026-12-08

### 文档
- 在 `README.md` 与 `README.en.md` 新增 DeepClub 深云双主题宣传横幅（自动适配 GitHub 明暗主题，中英文静态资源收录于 `docs/assets/`），并更新兼容表主线版本号至 `0.3.x`。

## [0.3.0] - 2026-12-08

对齐 RunnerGuard 实时监控能力、兼容 DSH `0.2.2-rc.5` / `0.2.3-alpha.4`，并完成三批全量性能、双主题 UI 与运维管控升级。

### 基础能力与历史 PR 合入
- **RunnerGuard 能力全对齐 & DSH 0.2.3 安全加固**：新增原生 DSH 右侧栏监视面板与实时徽标、GitHub REST API ETag 304 同步、置顶进行中/排队中任务区与跨仓库 Recent Runs、2 次防抖离线告警；全路由声明 `auth: 'required'` + 回环与 `PeerScope` 校验（401/403/503），补齐 `SidebarRightGuideEntry.id` 与 `injected.effect` 热重载清理。
- **合入历史特性**：远端 Windows+WSL 隧道 `wslDistro`（Closes #1 / #2）、单次 RTT 近实时批量探针 `api/live`（Closes #3 / #8）、看板卡片自适应列宽与断行（Closes #4 / #5）、看板本地时区渲染（Closes #6 / #7）、`busy → idle` 自动采集入库（Closes #9 / #10）。

### 性能与核心引擎（Batch 1）
- **传输层安全与复用**：`execCapture` 新增 `maxStdoutBytes`（默认 16 MiB）防 OOM 截断与 `truncated` 标记；严格校验并 `shq` 转义 `docker exec` 容器名、`wslDistro` 与 `systemctl show` 单元名；非 Windows SSH 支持按用户 0700 目录自动开启 OpenSSH `ControlMaster=auto / ControlPersist=60` 连接复用（支持 `DSH_RUNNER_WATCHER_NO_SSH_MUX=1` 或 `spec.noMux` 关闭）。
- **近实时探针并发与退避**：`collectLiveStatus` 改为有界并发（上限 6）；`buildLiveStatusScript` 单主机仅执行一次 `ps -eo args`；新增 `createLiveBackoffTracker` 对离线/失败主机指数退避并在恢复后立即清零。
- **增量日志采集与存储缓存**：`_diag` 采集基于 `<dataDir>/.collect_cache.json`（文件名 + 体积 + mtime）跳过未变化的历史日志并按主机去重进程查询；`loadJobs` / `loadJsonl` 增加 `(mtimeMs, size)` 内存缓存；`session.collect()` 新增节流版 `compactSnapshots` 防止 `snapshots.jsonl` 无限膨胀。
- **持久化 ETag 与零冗余落盘**：`github-live` 持久化有界 120 条 `.github_etag.json` 缓存，内存维护 `lastState` 并在无实质变更时跳过 `last_state.json` 覆写；暴露 `getCachedState()` 与 `updateRuntimeConfig()` 供设置热生效。

### 侧栏双主题、可见性门控与交互升级（Batch 2）
- **可见性门控与低频徽标心跳**：原生右侧栏 `NativeBody` 接入 `useTabInfo().tab.visible`，侧栏隐藏/折叠时自动暂停高频轮询；主挂载层维护 60s 轻量徽标心跳并在面板可见时自动避让，确保未展开侧栏前标签徽标依然实时。
- **渲染性能优化**：将 1Hz 任务耗时跳秒下沉到 `ActiveJobCard` 局部组件，顶层改为 30s 相对时间节拍；`POST /api/refresh` 直接消费返回的 `StatusPayload`，消除重复 `/api/status` 请求。
- **明暗双主题与矢量图标**：补齐 Light / Dark 两套 `--rw-*` 语义变量（映射 DSH `--dsw-alias-*` + `[data-theme]` / `.light` / `.dark` / `prefers-color-scheme` 回退），明暗双主题正文对比度均 `>= 4.5:1`；全部零散 Emoji 替换为内联 SVG 图标；独立看板 `dashboard.html.tpl` 升级为明暗双主题并支持 `?theme=light|dark` 与页内切换。
- **窄栏搜索筛选、分组折叠与多卡展开**：300–420px 窄栏零横向溢出；新增搜索框（匹配名称/仓库/主机组/标签）、状态筛选芯片（全部 / 运行中 / 离线）、`localStorage` 持久化分组折叠与多 Runner 同时展开对比。
- **实时交互图表与持久化告警抽屉**：日趋势/热力图/近期条/微图升级为 `useMemo` 几何 + React 悬浮提示卡片；顶栏告警计数胶囊可打开告警历史抽屉并一键清空。

### 运维控制、设置与 AI 排障工具（Batch 3）
- **GitHub Actions 快捷控制**：新增 `POST api/actions/cancel` 与 `POST api/actions/rerun`（支持 `failedOnly`），复用 Token 解析与 401 自动刷新重试，严格校验 `owner/repo` 与正整数 `runId`，侧栏提供二次确认操作。
- **自托管 Runner 运维**：新增 `GET api/runners/logs`（最新 Listener/Worker 日志尾部读取并自动脱敏 GitHub Token / Bearer / Authorization / `--token` / `--password` / `TOKEN=` / `SECRET=` / `PASSWORD=`）、`POST api/runners/restart`（安全转义 systemd / `svc.sh` / macOS `launchctl`）、`POST api/runners/clean-work`（忙碌时 `409` 拒绝、严格校验 `installDir` 内路径与符号链接防逃逸、默认保留 `_tool`）、`GET api/runners/troubleshoot`（一键生成 Markdown AI 排障摘要）。
- **UI 注册表管理与运行时配置**：新增 `POST api/registry/{add,remove,discover,adopt}`（支持 `bindRunnerId` 原地将 `github-only` Runner 升级为可探测 Runner 并保留身份）；新增 `GET / PATCH api/settings`（持久化 `<dataDir>/settings.json`，Webhook 仅返回脱敏地址且强制 SSRF 校验，修改规则免重启热生效）。
- **持久化增强告警引擎**：`<dataDir>/alerts.json`（最多保留 50 条）统一收敛 `offline`、`recovered`、`queue_stuck`、`job_hung`、`work_dir_full`、`restart_spike` 六类告警，支持去重冷却、非阻塞 5s Webhook 推送、`GET api/alerts`、`POST api/alerts/clear` 并合并进 `GET api/status`。
- **新增 2 个 AI 工具**：`runner_watcher_live`（实时聚合状态、活跃/排队任务、近期运行、告警与 API 配额）与 `runner_watcher_job_log`（返回脱敏 `_diag` worker 尾部日志与 GitHub 失败步骤摘要）。

## [0.2.0] - 2026-10-19

适配 DSH 0.2.1-rc.2 与 Web 仪表盘稳定性修复。

### 修复
- **Web 仪表盘路由 500**：修复读取 HTML 看板时 `s is not defined` 作用域问题（Closes #11）。

### 优化
- **批量日志抓取**：优化 `readTexts` 批量抓取，显著降低跨主机与远端 SSH RTT 延迟。
- **状态缓存防抖**：直接读取本地落盘的 `last_state.json`，避免在网络异常时导致页面阻塞。

## [0.1.0] - 2026-09-15

首个公开版本。仓库：<https://github.com/meyaomiao/dsh-runner-watcher>。

### 新增

- **runner 注册表**：runner 是数据而不是写死的路径，支持手工导入与自动关联混用。
- **身份优先的自动关联**：按 `agentId` → `githubUrl+agentName` → 传输+路径的优先级匹配；runner 换目录会更新原条目而不是新增；先按路径登记、后读到 `.runner` 时会原地升级；主机无应答时不误判为 missing；重复 agent 会显式告警。
- **三种传输**：`local`（本机，任意系统）、`wsl`（`wsl.exe`）、`ssh`（远端 POSIX），暴露同一组读写接口。
- **自动发现**：systemd 单元的 `WorkingDirectory` → Windows 服务的 `PathName` → 约定路径扫描，按可靠性排序。
- **日志解析**：从 Listener/Worker 日志还原任务的起止、结果、步骤、子进程、错误行与日志体积；按「同名 + 启动时间相近」配对。
- **RPS 评分模型**：可靠 40% + 速度 25% + 效率 20% + 稳定 15%，缺维度自动重新归一化；难度作为独立的工作负载指标不参与评分。
- **滚动 RPS 趋势**：每个点覆盖最近 N 次（默认 6）任务。
- **交互式仪表盘**：canvas 手绘趋势图，支持准星吸附、悬浮看四维明细、图例开关、按 runner 分线；单文件、可 `file://` 直接打开。
- **DSH 插件**：9 个 `runner_watcher_*` 工具；`/dsh-runner-watcher` 路由提供看板与 JSON 接口；`webServer` 为可选依赖，headless profile 照常注册工具。
- **独立 CLI**：`status` / `list` / `add` / `remove` / `discover` / `adopt` / `collect` / `analyze` / `dashboard` / `serve`。
- **零运行时依赖**，无构建步骤。

### 测试

- 64 项单元测试（解析、评分、注册表关联、存储、插件契约）。
- `scripts/smoke.mjs` 端到端冒烟：造一个合成 runner 安装目录，验证导入→去重→发现→关联→采集→幂等复采→分析→出图。
