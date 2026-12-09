<div align="center">

# 🔭 dsh-runner-watcher

**Self-hosted GitHub Actions runner observability for [DeepSeek Harness](https://github.com/deepseek-ai): import runners yourself or let auto-discovery link them, then score how well each runner actually performs (RPS) and watch that score move over time.**

[![dsh-plugin](https://img.shields.io/badge/dsh-plugin-4d6bfe)](https://github.com/topics/dsh-plugin)
[![license](https://img.shields.io/badge/license-MIT-green)](./LICENSE)
![node](https://img.shields.io/badge/node-%E2%89%A522-blue)
![deps](https://img.shields.io/badge/dependencies-0-brightgreen)

</div>

![dashboard](./docs/screenshots/dashboard.png)

## 🤝 Partners

### DeepClub

<a href="https://deepclub.net">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/deepclub-banner-en-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/deepclub-banner-en-light.png">
    <img src="docs/assets/deepclub-banner-en-dark.png" alt="DeepClub · Unified LLM API Gateway deepclub.net" width="760">
  </picture>
</a>

**[DeepClub](https://deepclub.net)** — Unified LLM API Gateway (`https://deepclub.net/v1`): one API key for frontier models (Claude Opus 5.5, GPT-6.2, Gemini 4, DeepSeek V4.1, GLM-5.3) with native OpenAI, Anthropic Messages, and Gemini endpoints, 100% intact thinking chains, zero prompt bloat, sub-second failover, pay-as-you-go & Zero Data Retention (ZDR).

### MIYUN

<a href="https://momotoken.win"><img src="docs/assets/miyun-banner.png" alt="MIYUN · multi-model AI API aggregation platform, momotoken.win" width="760"></a>

**[MIYUN](https://momotoken.win)** — a multi-model AI API aggregation platform: stable output quality, fast access to new models, one API across providers, pay-as-you-go with a single balance.

## Why

Runners installed months ago answer none of the questions that actually matter: what is running right now, is this machine getting slower, and which of my two runners should I trust? `dsh-runner-watcher` turns those into one pipeline — **register → collect → score → chart**.

## Two ways to attach a runner

Runners live in a **registry**, not in hard-coded paths.

**Import by hand** — point at the install directory (the one holding `.runner`):

```bash
dsh-runner-watcher add --kind wsl   --distro Ubuntu --path /opt/actions-runner
dsh-runner-watcher add --kind local --path /opt/actions-runner
dsh-runner-watcher add --kind ssh   --host build-01 --user ci --path /home/ci/actions-runner
# Remote Windows host routing commands into its WSL distro
dsh-runner-watcher add --kind ssh   --host win-pc --user ci --wsl-distro Ubuntu --path /opt/actions-runner
```

**Or auto-discover and auto-associate:**

```bash
dsh-runner-watcher discover --transport wsl:Ubuntu          # inspect first (lands as pending)
dsh-runner-watcher discover --transport wsl:Ubuntu --adopt  # register what it finds
dsh-runner-watcher discover                                 # default sweep: this machine + every WSL distro + known hosts
```

Matching is **identity-first**, so a runner that moved directories or was reinstalled updates its existing entry instead of creating a duplicate:

| Association key | Priority | Why |
| --- | --- | --- |
| `agentId` | highest | GitHub-assigned; survives reinstalls and moves |
| `githubUrl` + `agentName` | next | covers hand-written entries |
| `transport` + install path | last resort | only when `.runner` cannot be read |

A host that never answered leaves its runners at their last known state (not `missing`). Two entries resolving to one agent raise an explicit `WARNING duplicate agent` rather than being silently merged.

## RPS: how well did the runner perform?

`difficulty` describes how heavy the work was and is deliberately **not** part of any score — a runner is not worse for being handed harder jobs.

| Leg | Weight | 0–100 meaning |
| --- | --- | --- |
| reliability | 40% | success rate; failure 0, cancelled/skipped 35, success 100 |
| speed | 25% | versus the **same job name's** median duration; median = 50, 2× faster ≈ 90 |
| efficiency | 20% | child-process busy ratio + relative speed + success bonus |
| stability | 15% | fewer log errors, failed steps and non-zero exits |

Grades: **S** ≥90 / **A** ≥80 / **B** ≥70 / **C** ≥60 / **D** ≥50 / **F** <50.

The trend chart plots a **rolling RPS** (trailing 6 jobs by default), not three unrelated lines stacked together.

## Install

```bash
npm i -g dsh-runner-watcher
dsh plugin --profile web add dsh-runner-watcher

# or straight from GitHub
dsh plugin --profile web add github:meyaomiao/dsh-runner-watcher

# or clone and mount locally
git clone https://github.com/meyaomiao/dsh-runner-watcher.git
cd dsh-runner-watcher && node scripts/smoke.mjs
dsh plugin --profile web add .
```

The bundled `cordis.patch.yml` inserts the plugin into the tree — no manual patch editing. Restart dsh web and hard-refresh.

## Native DSH Sidebar & Live Monitoring

- **Compatibility**: DSH `0.2.1-rc.2`, `0.2.2-rc.5`, and `0.2.3-alpha.4` (official `sidebarRightTabs` + `betterSidebar` fallback; `auth: 'required'`, loopback enforcement, and DSH `0.2.3-alpha.2+` `PeerScope` validation).
- **Live Sidebar Badge**: Tab title updates live (`Runner 10/10 ▶2`) with semantic status color dot.
- **GitHub Live Sync (Optional, Zero-Quota ETag 304)**: Automatically discovers repo & org runners, active/queued self-hosted & GitHub-hosted jobs with weighted step progress, latest 15 cross-repo runs, dynamic 15s/60s polling, and 2-poll debounced offline/recovery alerts when `config.githubToken`, `GITHUB_TOKEN`, `GH_TOKEN`, or `gh auth token` is available. Cleanly degrades to local/SSH-only mode when no token is present.
- **Single-Roundtrip Live Probe + Auto-Collect**: Batched `livestatus` probe with process-evidence fallback (works on macOS/launchd) and optional `busy → idle` automatic job ingestion.

## Tools

`runner_watcher_status`, `runner_watcher_list`, `runner_watcher_add`, `runner_watcher_remove`, `runner_watcher_discover`, `runner_watcher_adopt`, `runner_watcher_collect`, `runner_watcher_analyze`, `runner_watcher_dashboard`.

The dashboard is served at `/dsh-runner-watcher` with JSON endpoints `GET api/status`, `POST api/refresh`, `GET api/live`, `GET api/analyze` (`?summary=1`), `GET api/jobs` (`?latest=1`), `GET api/insights`, `GET api/registry`, and `GET api/origin`. `webServer` is an **optional** dependency: headless profiles still load the plugin and register its tools.

## CLI

```bash
dsh-runner-watcher status
dsh-runner-watcher list
dsh-runner-watcher discover --transport wsl:Ubuntu --adopt
dsh-runner-watcher collect --hours 168
dsh-runner-watcher analyze --hours 48 --json
dsh-runner-watcher dashboard --open
dsh-runner-watcher serve --port 8790
```

## Privacy & Security

Local/SSH probes read `.runner`, `_diag`, process and systemd/cgroup data only, and never read `.credentials`. Optional GitHub live sync makes read-only GET requests to `api.github.com` with ETag 304 caching only when a token or `gh` CLI login is configured; without credentials it degrades silently to local/SSH-only mode. All HTTP routes enforce loopback-only access, `auth: 'required'`, and DSH `0.2.3-alpha.2+` owner `PeerScope` validation.

## Development

```bash
pnpm install            # devDependencies for client bundle & typecheck (0 runtime deps)
pnpm run build          # build src/ -> lib/client.js
pnpm run typecheck      # tsc --noEmit
node --test             # full unit test suite
node scripts/smoke.mjs  # end-to-end over a synthetic runner install
```

## License

[MIT](./LICENSE) © meyaomiao
