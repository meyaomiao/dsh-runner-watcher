/**
 * dsh-runner-watcher — DSH (DeepSeek Harness) plugin entry.
 *
 * Hosts self-hosted GitHub Actions runner observability inside DSH:
 *
 *   tools       — runner_watcher_* tools the agent can call directly
 *   webServer   — dashboard & JSON APIs served at /dsh-runner-watcher (optional service)
 *
 * Security & compatibility:
 *   - Routes declare `auth: 'required'` for DSH 0.2.3-alpha.2+ WebServer.
 *   - Handlers verify both loopback origin (`isLoopback`) and DSH 0.2.3+
 *     `PeerScope` (`peer.signal?.aborted` -> 401, `peer.principal?.kind !== 'owner'`
 *     -> 403, malformed -> 503), while remaining compatible with DSH 0.2.1/0.2.2
 *     where `peer` is `undefined` on loopback.
 *
 * @module dsh-runner-watcher
 */

import fs from 'node:fs/promises';
import { createAlertsEngine } from './core/alerts-engine.js';
import {
  buildScope,
  createGithubLive,
  extractCustomLabels,
  inferHostGroup,
  repoOf,
} from './core/github-live.js';
import { buildInsights } from './core/insights.js';
import * as livestatus from './core/livestatus.js';
import { createOpsService, isGithubOnlyRunner, redactSecrets } from './core/ops.js';
import { createOpsRouter } from './core/ops-router.js';
import { resolveDataDir } from './core/paths.js';
import { DEFAULT_SETTINGS, openSession } from './core/session.js';
import { createSettingsStore } from './core/settings.js';
import { filterWindow } from './core/store.js';
import { formatBytes, formatDuration, gradeOf } from './core/util.js';

export const name = 'dsh-runner-watcher';

/** `tools` is required; the dashboard attaches only where a web server exists. */
export const inject = ['tools'];

export const DASHBOARD_PATH = '/dsh-runner-watcher';

const MAX_JSON_BODY_BYTES = 16 * 1024;

/** Allow only local loopback callers (127.0.0.0/8, ::1, and IPv4-mapped loopback). */
export function isLoopback(req) {
  const remote = String(req?.socket?.remoteAddress ?? '').trim();
  if (!remote) return false;
  if (remote === '127.0.0.1' || remote === '::1' || remote === '::ffff:127.0.0.1') return true;
  if (/^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(remote)) return true;
  return /^::ffff:127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(remote);
}

/**
 * Validate DSH 0.2.3-alpha.2+ `PeerScope` passed as the 3rd route handler argument.
 *
 * - `peer === undefined`: allowed when caller already passed `isLoopback(req)`
 *   (preserves compatibility with DSH 0.2.1 / 0.2.2 hosts that invoke 2-arg handlers).
 * - `peer.signal?.aborted === true`: 401 (expired/disconnected session).
 * - `peer.principal?.kind !== 'owner'`: 403 (non-owner principal).
 * - Malformed object / missing `principal.kind` / non-boolean `signal.aborted`: 503.
 */
export function validatePeer(peer) {
  if (peer === undefined) return { ok: true };
  if (peer === null || typeof peer !== 'object') {
    return { ok: false, status: 503, error: 'malformed peer scope' };
  }
  if (peer.signal !== undefined && peer.signal !== null) {
    if (typeof peer.signal !== 'object' || typeof peer.signal.aborted !== 'boolean') {
      return { ok: false, status: 503, error: 'malformed peer signal' };
    }
    if (peer.signal.aborted) {
      return { ok: false, status: 401, error: 'peer session aborted' };
    }
  }
  if (!peer.principal || typeof peer.principal !== 'object' || typeof peer.principal.kind !== 'string') {
    return { ok: false, status: 503, error: 'malformed peer principal' };
  }
  if (peer.principal.kind !== 'owner') {
    return { ok: false, status: 403, error: 'owner principal required' };
  }
  return { ok: true };
}

function sendJson(res, status, body, extraHeaders = {}) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    ...extraHeaders,
  });
  res.end(JSON.stringify(body));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    if (req.body !== undefined) {
      if (typeof req.body === 'object' && req.body !== null) return resolve(req.body);
      try {
        return resolve(JSON.parse(String(req.body)));
      } catch {
        return reject(Object.assign(new Error('invalid JSON body'), { status: 400 }));
      }
    }
    if (typeof req.on !== 'function') return resolve({});
    let bytes = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk));
      bytes += buf.length;
      if (bytes > MAX_JSON_BODY_BYTES) {
        reject(Object.assign(new Error('request body too large'), { status: 413 }));
        req.destroy?.();
        return;
      }
      chunks.push(buf);
    });
    req.on('end', () => {
      const text = Buffer.concat(chunks).toString('utf8').trim();
      if (!text) return resolve({});
      try {
        resolve(JSON.parse(text));
      } catch {
        reject(Object.assign(new Error('invalid JSON body'), { status: 400 }));
      }
    });
    req.on('error', (err) => reject(err));
  });
}

/** Tool output contract: a plain string with a presentation title. */
function stringOutput(title) {
  return {
    schema: { type: 'string' },
    render: (_args, value) => [{ type: 'text', text: String(value) }],
    presentationMeta: () => ({ title }),
  };
}

function fmtRunnerLine(r) {
  const id = r.identity ?? {};
  const suffix = r.error ? `  error=${r.error}` : '';
  return `- ${r.label}  [${r.state}]  ${r.source}${suffix}\n    repo=${id.githubUrl ?? '-'}  agent=${id.agentName ?? '-'}#${id.agentId ?? '-'}  pool=${id.poolName ?? '-'}`;
}

function fmtRunnerHealth(r) {
  const lines = [
    `- ${r.label}  [${r.state}]`,
    `    dir      ${r.install_dir}`,
    `    unit     ${r.unit ?? '-'}  ${r.unit_state ?? '-'}/${r.unit_enabled ?? '-'}  restarts=${r.n_restarts ?? 0}`,
    `    memory   current=${formatBytes(r.memory_current_bytes)}  peak=${formatBytes(r.memory_peak_bytes)}`,
    `    cpu      ${((r.cpu_usage_sec ?? 0) / 60).toFixed(1)} min total`,
    `    process  rss=${formatBytes(r.process_rss_bytes)}  listener=${r.listener_running ? 'up' : 'down'}  worker=${r.worker_running ? 'up' : 'down'}`,
    `    disk     _work=${formatBytes(r.work_bytes)}`,
    `    job      ${r.current_job ? `${r.current_job.name} (since ${r.current_job.started})` : 'idle'}`,
  ];
  if (r.error) lines.push(`    error    ${r.error}`);
  return lines.join('\n');
}

function fmtRpsLine(label, rps) {
  if (!rps) return `${label}: no data`;
  return `${label}: RPS ${rps.score ?? '-'} (${rps.grade ?? gradeOf(rps.score)})  reliability=${rps.reliability ?? '-'}  speed=${rps.speed ?? '-'}  efficiency=${rps.efficiency ?? '-'}  stability=${rps.stability ?? '-'}  done=${rps.n}`;
}

function fmtAnalysis(stats) {
  const lines = [
    `window=${stats.windowHours}h  jobs=${stats.completed}  success=${stats.success}  failed=${stats.failed}  success_rate=${(stats.success_rate * 100).toFixed(1)}%`,
    `duration p50=${formatDuration(stats.duration_p50)} p95=${formatDuration(stats.duration_p95)}  workload_avg=${stats.difficulty_avg}`,
    fmtRpsLine('overall', stats.rps),
    '',
    'per runner:',
  ];
  for (const [runnerName, group] of Object.entries(stats.by_runner ?? {})) {
    lines.push(
      `  ${runnerName}: RPS ${group.rps ?? '-'} (${group.grade ?? '-'})  jobs=${group.count}  success=${(group.success_rate * 100).toFixed(1)}%  p50=${formatDuration(group.duration_p50)}`,
    );
  }
  if (stats.by_job_name?.length) {
    lines.push('', 'per job (top):');
    for (const group of stats.by_job_name.slice(0, 10)) {
      lines.push(
        `  ${group.name}: RPS ${group.rps ?? '-'} (${group.grade ?? '-'})  jobs=${group.count}  success=${(group.success_rate * 100).toFixed(1)}%  p50=${formatDuration(group.duration_p50)}`,
      );
    }
  }
  if (stats.weakest?.length) {
    lines.push('', 'weakest jobs (lowest job_score):');
    for (const job of stats.weakest.slice(0, 5)) {
      lines.push(
        `  ${job.started}  ${job.runner}  ${job.name}  ${job.result}  score=${job.job_score}  dur=${formatDuration(job.duration_sec)}`,
      );
    }
  }
  return lines.join('\n');
}

function fmtLiveOverview(status) {
  const runners = Array.isArray(status.runners) ? status.runners : [];
  const activeJobs = Array.isArray(status.active_jobs) ? status.active_jobs : [];
  const recentRuns = Array.isArray(status.recent_runs) ? status.recent_runs : [];
  const alerts = Array.isArray(status.alerts) ? status.alerts : [];
  const sync = status.sync ?? {};
  const rl = status.rate_limit ?? null;

  const isOnline = (r) => {
    if (r.github) return r.github.status === 'online';
    return r.state === 'idle' || r.state === 'busy' || r.listener_running === true || r.worker_running === true;
  };
  const isBusy = (r) => {
    if (r.github) return r.github.status === 'online' && r.github.busy === true;
    return r.state === 'busy' || r.worker_running === true || Boolean(r.current_job);
  };

  const online = runners.filter(isOnline).length;
  const busy = runners.filter(isBusy).length;
  const offline = runners.length - online;

  const lines = [
    `account=${status.account_login ?? '-'}  mode=${sync.mode ?? '-'}  synced=${status.ts ?? '-'}  watched_repos=${status.watched_repo_count ?? 0}/${status.scanned_repo_count ?? 0}`,
  ];
  if (rl) {
    lines.push(`quota=${rl.remaining}/${rl.limit}${rl.reset_at ? `  reset=${rl.reset_at}` : ''}`);
  } else if (sync.status_note) {
    lines.push(`note=${sync.status_note}`);
  }
  lines.push(`runners: total=${runners.length}  online=${online}  busy=${busy}  offline=${offline}`);

  if (runners.length) {
    lines.push('');
    for (const r of runners) {
      const scope = r.scope?.display_name || r.scope?.full_name || '-';
      const group = r.host_group || '-';
      const probeSummary = r.probe?.connected
        ? `mem=${formatBytes(r.memory_current_bytes)} cpu=${((r.cpu_usage_sec ?? 0) / 60).toFixed(1)}m _work=${formatBytes(r.work_bytes)}`
        : (r.probe?.source ?? 'no-probe');
      const jobNote = r.current_job ? `  job=${r.current_job.name}` : '';
      lines.push(`- ${r.label}  [${r.state}]  group=${group}  scope=${scope}  (${probeSummary})${jobNote}`);
    }
  }

  lines.push('', `active_jobs (${activeJobs.length}):`);
  if (!activeJobs.length) {
    lines.push('  (none)');
  } else {
    for (const j of activeJobs.slice(0, 15)) {
      const kindTag = j.is_queued ? 'queued' : `${j.status} ${j.progress_percent ?? 0}%`;
      const stepNote = j.current_step ? `  step=${j.current_step}` : '';
      const runnerNote = j.runner_name ? `  runner=${j.runner_name}` : '';
      lines.push(
        `  - ${j.repo_full_name || '-'}  ${j.workflow_name} #${j.run_number ?? 0} / ${j.job_name}  [${kindTag}]  elapsed=${formatDuration(j.elapsed_sec)}${runnerNote}${stepNote}`,
      );
    }
  }

  lines.push('', `recent_runs (${recentRuns.length}):`);
  if (!recentRuns.length) {
    lines.push('  (none)');
  } else {
    for (const r of recentRuns.slice(0, 10)) {
      const outcome = r.conclusion || r.status || '-';
      lines.push(
        `  - ${r.repo_full_name || '-'}  ${r.workflow_name} #${r.run_number ?? 0} (${r.head_branch ?? '-'})  [${outcome}]  dur=${formatDuration(r.duration_sec)}`,
      );
    }
  }

  lines.push('', `alerts (${alerts.length}):`);
  if (!alerts.length) {
    lines.push('  (none)');
  } else {
    for (const a of alerts.slice(0, 10)) {
      lines.push(
        `  - [${String(a.severity ?? 'info').toUpperCase()}] ${a.kind}  ${a.at ?? '-'}  ${a.message ?? a.runner_name ?? ''}`,
      );
    }
  }

  return lines.join('\n');
}

function enrichRunnerRow(row, liveRow, hostGroupRules) {
  const out = { ...row };
  const repoFull = out.scope?.full_name || repoOf(out.identity?.githubUrl);
  if (!out.scope && repoFull) {
    out.scope = buildScope({ kind: 'repo', fullName: repoFull });
  }
  if (!out.host_group || (Array.isArray(hostGroupRules) && hostGroupRules.length > 0)) {
    out.host_group = inferHostGroup({
      name: out.identity?.agentName || out.label,
      os: out.os,
      labels: out.labels,
      transport: out.transport,
      hostGroupRules,
    });
  }
  if (!Array.isArray(out.labels)) out.labels = [];
  if (!Array.isArray(out.custom_labels)) out.custom_labels = extractCustomLabels(out.labels);

  const hasTransportPath = Boolean(out.transport?.path);
  const isGithubOnly = !hasTransportPath || (Array.isArray(out.tags) && out.tags.includes('github-only'));

  if (liveRow) {
    if (liveRow.memCurrent != null) out.memory_current_bytes = liveRow.memCurrent;
    if (liveRow.memPeak != null) out.memory_peak_bytes = liveRow.memPeak;
    if (liveRow.cpuSec != null) out.cpu_usage_sec = Math.round(liveRow.cpuSec * 1000) / 1000;
    if (liveRow.unit) out.unit = liveRow.unit;
    if (liveRow.restarts != null) out.n_restarts = liveRow.restarts;
    // When GitHub live data is absent, let SSH/local probe drive the state.
    if (!out.github) {
      out.state = liveRow.state ?? out.state;
      out.listener_running = liveRow.listener;
      out.worker_running = liveRow.worker;
      if (liveRow.state === 'busy' && liveRow.job && !out.current_job) {
        out.current_job = { name: liveRow.job, started: null };
      } else if (liveRow.state !== 'busy') {
        out.current_job = null;
      }
    }
    out.probe = {
      configured: true,
      connected: liveRow.state !== 'unknown',
      source: out.transport?.kind ?? 'local',
      unit: liveRow.unit ?? out.unit ?? null,
      memory_current_bytes: liveRow.memCurrent ?? out.memory_current_bytes ?? 0,
      memory_peak_bytes: liveRow.memPeak ?? out.memory_peak_bytes ?? 0,
      cpu_usage_sec: out.cpu_usage_sec ?? 0,
      listener: liveRow.listener,
      worker: liveRow.worker,
    };
  } else if (isGithubOnly) {
    out.probe = {
      configured: false,
      connected: false,
      source: 'github-only',
    };
  } else {
    const failed = Boolean(out.error) || out.state === 'error' || out.state === 'missing';
    const hasMetrics = Boolean(
      out.memory_current_bytes || out.process_rss_bytes || out.unit || out.listener_running || out.worker_running,
    );
    out.probe = {
      configured: true,
      connected: !failed && hasMetrics,
      source: out.transport?.kind ?? 'local',
      unit: out.unit ?? null,
      memory_current_bytes: out.memory_current_bytes ?? 0,
      memory_peak_bytes: out.memory_peak_bytes ?? 0,
      cpu_usage_sec: out.cpu_usage_sec ?? 0,
      error: out.error ?? null,
    };
  }

  return out;
}

export function apply(ctx, config = {}) {
  const dataDir = resolveDataDir(config);
  const settings = {
    windowHours: Number(config.windowHours ?? DEFAULT_SETTINGS.windowHours),
    rollingWindow: Number(config.rollingWindow ?? DEFAULT_SETTINGS.rollingWindow),
    autoDiscover: config.autoDiscover ?? DEFAULT_SETTINGS.autoDiscover,
    autoAdopt: config.autoAdopt ?? DEFAULT_SETTINGS.autoAdopt,
    refreshSeconds: Number(config.refreshSeconds ?? DEFAULT_SETTINGS.refreshSeconds),
    liveIntervalSec: Number(config.liveIntervalSec ?? DEFAULT_SETTINGS.liveIntervalSec ?? 0),
    autoCollectOnIdle: config.autoCollectOnIdle ?? DEFAULT_SETTINGS.autoCollectOnIdle ?? false,
    autoCollectCooldownSec: Number(
      config.autoCollectCooldownSec ?? DEFAULT_SETTINGS.autoCollectCooldownSec ?? 600,
    ),
    skipWorkSize: config.skipWorkSize ?? DEFAULT_SETTINGS.skipWorkSize ?? false,
    dirSizeTimeoutMs: Number(config.dirSizeTimeoutMs ?? DEFAULT_SETTINGS.dirSizeTimeoutMs ?? 5000),
    githubLive: config.githubLive ?? DEFAULT_SETTINGS.githubLive ?? true,
  };
  const hostGroupRules = Array.isArray(config.hostGroupRules) ? config.hostGroupRules : [];
  const session = () => openSession({ dataDir, settings });
  const githubLive = createGithubLive({
    dataDir,
    logger: ctx.logger,
    config: {
      githubLive: settings.githubLive,
      githubToken: config.githubToken,
      pinnedRepos: config.pinnedRepos,
      hostGroupRules,
      selfHostedLabelPatterns: config.selfHostedLabelPatterns,
    },
    ...(config.fetchImpl ? { fetchImpl: config.fetchImpl } : {}),
    ...(config.execTokenImpl ? { execTokenImpl: config.execTokenImpl } : {}),
  });

  const settingsStore = createSettingsStore({
    dataDir,
    config: {
      pinnedRepos: config.pinnedRepos,
      hostGroupRules,
      selfHostedLabelPatterns: config.selfHostedLabelPatterns,
      alerts: config.alerts,
    },
    onUpdate(next) {
      if (typeof githubLive.updateRuntimeConfig === 'function') {
        githubLive.updateRuntimeConfig({
          pinnedRepos: next.pinnedRepos,
          hostGroupRules: next.hostGroupRules,
          selfHostedLabelPatterns: next.selfHostedLabelPatterns,
        });
      }
    },
  });
  settingsStore.load().catch(() => {});

  const alertsEngine = createAlertsEngine({
    dataDir,
    getSettings: () => settingsStore.get(),
    logger: ctx.logger,
    ...(config.fetchImpl ? { fetchImpl: config.fetchImpl } : {}),
  });

  // Shared near-real-time probe cache & auto-collect bookkeeping so both web
  // routes and AI tools observe the same live snapshot without blocking.
  let liveCache = { ts: null, runners: [], errors: [] };
  let collectRunning = false;
  let autoCollectCount = 0;
  let lastAutoCollectAt = null;
  let p95Cache = { at: 0, overallP95: null, byJobName: null };
  const removedRunnerIds = new Set();

  const getP95Summary = async () => {
    const nowMs = Date.now();
    if (p95Cache.at && nowMs - p95Cache.at < 60_000) return p95Cache;
    try {
      const s = await session();
      const stats = await s.analyze({ hours: settings.windowHours });
      const byJobName = {};
      for (const item of stats.by_job_name ?? []) {
        if (item?.name && Number.isFinite(item.duration_p95) && item.duration_p95 > 0) {
          byJobName[item.name] = item.duration_p95;
        }
      }
      p95Cache = {
        at: nowMs,
        overallP95: Number.isFinite(stats.duration_p95) && stats.duration_p95 > 0 ? stats.duration_p95 : null,
        byJobName,
      };
    } catch {
      p95Cache = { at: nowMs, overallP95: null, byJobName: null };
    }
    return p95Cache;
  };

  const buildStatusPayload = async () => {
    await settingsStore.load();
    const runtimeSettings = settingsStore.get();
    const activeHostGroupRules = runtimeSettings.hostGroupRules;

    let state = typeof githubLive.getCachedState === 'function' ? githubLive.getCachedState() : null;
    if (!state) {
      try {
        state = JSON.parse(await fs.readFile(githubLive.statePath, 'utf8'));
      } catch {
        state = { ts: null, runners: [] };
      }
    }

    let rawRunners = Array.isArray(state.runners)
      ? state.runners.filter((r) => !removedRunnerIds.has(r?.id))
      : [];
    const s = await session();
    const regRunners = s.listRunners();
    const regById = new Map(regRunners.map((r) => [r.id, r]));

    if (!rawRunners.length) {
      rawRunners = regRunners.map((r) => ({
        id: r.id,
        label: r.label,
        transport: r.transport,
        source: r.transport?.path ?? '',
        install_dir: r.transport?.path ?? '',
        identity: r.identity ?? {},
        unit: r.unit ?? null,
        tags: r.tags ?? [],
        state: r.state === 'present' ? 'unknown' : (r.state ?? 'unknown'),
        listener_running: false,
        worker_running: false,
        current_job: null,
      }));
    } else if (regRunners.length) {
      const seenIds = new Set();
      rawRunners = rawRunners.map((r) => {
        seenIds.add(r.id);
        const reg = regById.get(r.id);
        if (!reg) return r;
        const regPath = reg.transport?.path ?? '';
        return {
          ...r,
          label: reg.label ?? r.label,
          transport: reg.transport ?? r.transport,
          source: regPath || r.source || '',
          install_dir: regPath || r.install_dir || '',
          unit: reg.unit ?? r.unit ?? null,
          tags: Array.isArray(reg.tags) ? [...reg.tags] : (r.tags ?? []),
          identity: { ...(r.identity ?? {}), ...(reg.identity ?? {}) },
        };
      });
      for (const r of regRunners) {
        if (seenIds.has(r.id)) continue;
        rawRunners.push({
          id: r.id,
          label: r.label,
          transport: r.transport,
          source: r.transport?.path ?? '',
          install_dir: r.transport?.path ?? '',
          identity: r.identity ?? {},
          unit: r.unit ?? null,
          tags: r.tags ?? [],
          state: r.state === 'present' ? 'unknown' : (r.state ?? 'unknown'),
          listener_running: false,
          worker_running: false,
          current_job: null,
        });
      }
    }

    const liveById = new Map((liveCache.runners ?? []).map((r) => [r.id, r]));
    const liveByLabel = new Map((liveCache.runners ?? []).map((r) => [r.label, r]));
    const runners = rawRunners.map((r) =>
      enrichRunnerRow(r, liveById.get(r.id) ?? liveByLabel.get(r.label) ?? null, activeHostGroupRules),
    );

    const snap = githubLive.snapshot();
    const activeJobs = snap.fetched_at ? snap.active_jobs : (state.active_jobs ?? []);
    const recentRuns = snap.fetched_at ? snap.recent_runs : (state.recent_runs ?? []);
    const rawGithubAlerts = snap.alerts?.length ? snap.alerts : (!snap.fetched_at ? (state.alerts ?? []) : []);

    const hasInProgress = activeJobs.some(
      (j) => j?.is_in_progress === true || String(j?.status ?? '').toLowerCase() === 'in_progress',
    );
    const p95 = hasInProgress
      ? await getP95Summary()
      : { overallP95: p95Cache.overallP95, byJobName: p95Cache.byJobName };

    await alertsEngine.evaluate({
      runners,
      activeJobs,
      githubAlerts: rawGithubAlerts,
      p95ByJobName: p95.byJobName,
      overallP95: p95.overallP95,
    });

    return {
      ...state,
      ts: state.ts ?? liveCache.ts ?? null,
      runners,
      account_login: snap.account_login ?? state.account_login ?? null,
      scanned_repo_count: snap.scanned_repo_count || state.scanned_repo_count || 0,
      watched_repo_count: snap.watched_repo_count || state.watched_repo_count || 0,
      active_jobs: activeJobs,
      recent_runs: recentRuns,
      alerts: alertsEngine.getAlerts(),
      rate_limit: snap.rate_limit ?? state.rate_limit ?? null,
      sync: githubLive.info(),
      autoCollect: {
        enabled: settings.autoCollectOnIdle === true,
        running: collectRunning,
        count: autoCollectCount,
        lastAt: lastAutoCollectAt ? new Date(lastAutoCollectAt).toISOString() : null,
      },
    };
  };

  const ops = createOpsService({
    configToken: config.githubToken,
    ...(config.fetchImpl ? { fetchImpl: config.fetchImpl } : {}),
    ...(config.execTokenImpl ? { execToken: config.execTokenImpl } : {}),
    getRunnerStatus: async (runner) => {
      const status = await buildStatusPayload();
      const row = (status.runners ?? []).find((r) => r.id === runner.id || r.label === runner.label);
      if (row) return row;
      return (liveCache.runners ?? []).find((r) => r.id === runner.id || r.label === runner.label) ?? null;
    },
    getAlerts: () => alertsEngine.getAlerts(),
    onRunnerAdded: (runner) => {
      if (runner?.id) removedRunnerIds.delete(runner.id);
    },
    onRunnerRemoved: (runner) => {
      if (runner?.id) removedRunnerIds.add(runner.id);
    },
  });

  ctx.logger?.info?.(`[runner-watcher] data directory: ${dataDir}`);

  ctx.tools.register({
    name: 'runner_watcher_status',
    description:
      'Live status of every registered self-hosted GitHub Actions runner: state, cgroup memory/CPU, processes, _work size and the job currently running.',
    parameters: {
      type: 'object',
      properties: {
        verbose: { type: 'boolean', description: 'Include per-runner resource details (default true)' },
      },
      additionalProperties: false,
    },
    output: stringOutput('Runner Watcher status'),
    execute: async (args) => {
      const s = await session();
      const status = await s.liveStatus();
      if (!status.runners.length) {
        return `No runners registered yet (data dir: ${dataDir}).\nImport one with runner_watcher_add, or call runner_watcher_discover to find them automatically.`;
      }
      const verbose = args?.verbose !== false;
      const header = `host=${status.host?.hostname ?? '-'}  cpus=${status.host?.cpus ?? '-'}  runners=${status.runners.length}  ts=${status.ts}`;
      const body = status.runners.map((r) => (verbose ? fmtRunnerHealth(r) : fmtRunnerLine(r)));
      return [header, '', ...body].join('\n');
    },
  });

  ctx.tools.register({
    name: 'runner_watcher_list',
    description:
      'List the runner registry: which runners are registered, how each was added (manual/linked/adopted), and which discovered candidates are still pending.',
    parameters: { type: 'object', properties: {}, additionalProperties: false },
    output: stringOutput('Runner Watcher registry'),
    execute: async () => {
      const s = await session();
      const runners = s.listRunners();
      const pending = s.registry.pending ?? [];
      const lines = [`data dir: ${dataDir}`, `registered: ${runners.length}  pending: ${pending.length}`];
      if (runners.length) {
        lines.push('', 'registered:');
        for (const r of runners) {
          const transport = r.transport ?? {};
          const where =
            transport.kind === 'wsl'
              ? `wsl:${transport.distro}`
              : transport.kind === 'ssh'
                ? `ssh:${transport.user ? `${transport.user}@` : ''}${transport.host}${transport.wslDistro ? `(wsl:${transport.wslDistro})` : ''}`
                : transport.kind === 'docker'
                  ? `docker:${transport.host ? `${transport.host}:` : ''}${transport.container}`
                  : 'local';
          lines.push(
            `- ${r.id}  ${r.label}  [${where}] ${transport.path}  addedBy=${r.addedBy ?? '-'}  state=${r.state ?? '-'}  agent=${r.identity?.agentName ?? '-'}#${r.identity?.agentId ?? '-'}`,
          );
        }
      }
      if (pending.length) {
        lines.push('', 'pending (discovered, not yet registered):');
        for (const p of pending) {
          lines.push(`- ${p.id}  ${p.label ?? '-'}  ${p.path}  via=${p.via ?? '-'}  agent=${p.identity?.agentName ?? '-'}#${p.identity?.agentId ?? '-'}`);
        }
        lines.push('', 'Register them with runner_watcher_adopt (all, or an id list).');
      }
      return lines.join('\n');
    },
  });

  ctx.tools.register({
    name: 'runner_watcher_add',
    description:
      'Import one self-hosted runner into the registry by hand. Give the install directory (the folder containing .runner), reachable as local, WSL or SSH.',
    parameters: {
      type: 'object',
      properties: {
        kind: { type: 'string', enum: ['local', 'wsl', 'ssh'], description: 'How to reach the host' },
        path: { type: 'string', description: 'Runner install directory, e.g. /opt/actions-runner' },
        distro: { type: 'string', description: 'WSL distribution name (kind=wsl)' },
        host: { type: 'string', description: 'SSH host (kind=ssh)' },
        user: { type: 'string', description: 'SSH user (kind=ssh)' },
        port: { type: 'number', description: 'SSH port (kind=ssh)' },
        wslDistro: {
          type: 'string',
          description:
            'Run commands inside this WSL distro on the remote Windows host (kind=ssh), e.g. "Ubuntu"',
        },
        label: { type: 'string', description: 'Display name; defaults to the runner agent name' },
      },
      required: ['kind', 'path'],
      additionalProperties: false,
    },
    output: stringOutput('Runner Watcher add'),
    execute: async (args) => {
      const s = await session();
      const transport = { kind: args.kind, path: args.path };
      if (args.distro) transport.distro = args.distro;
      if (args.host) transport.host = args.host;
      if (args.user) transport.user = args.user;
      if (args.port) transport.port = args.port;
      if (args.wslDistro) transport.wslDistro = args.wslDistro;
      const { runner, created } = await s.addRunner({ transport, label: args.label });
      if (runner?.id) removedRunnerIds.delete(runner.id);
      const id = runner.identity ?? {};
      const wslTag = runner.transport.wslDistro ? `(wsl:${runner.transport.wslDistro})` : '';
      return [
        created ? `Registered ${runner.id}` : `Updated ${runner.id} (same GitHub agent was already registered)`,
        `  label    ${runner.label}`,
        `  source   ${runner.transport.kind}:${runner.transport.distro ?? runner.transport.host ?? ''}${wslTag}${runner.transport.path}`,
        `  repo     ${id.githubUrl ?? '-'}`,
        `  agent    ${id.agentName ?? '-'}#${id.agentId ?? '-'}`,
        '',
        'Run runner_watcher_collect to ingest its job history.',
      ].join('\n');
    },
  });

  ctx.tools.register({
    name: 'runner_watcher_remove',
    description: 'Remove a runner from the registry by id, label, agent name or install path. Collected job history is kept.',
    parameters: {
      type: 'object',
      properties: { selector: { type: 'string', description: 'Runner id, label, agent name or install path' } },
      required: ['selector'],
      additionalProperties: false,
    },
    output: stringOutput('Runner Watcher remove'),
    execute: async (args) => {
      const s = await session();
      const removed = await s.removeRunner(String(args.selector));
      if (!removed) return `No registered runner matches "${args.selector}".`;
      if (removed.id) removedRunnerIds.add(removed.id);
      return `Removed ${removed.id} (${removed.label}). Stored job history was kept.`;
    },
  });

  ctx.tools.register({
    name: 'runner_watcher_discover',
    description:
      'Scan hosts for runner installs and associate them with the registry. Matching is by GitHub agent identity, so an already-registered runner is updated in place instead of duplicated.',
    parameters: {
      type: 'object',
      properties: {
        transports: {
          type: 'array',
          items: { type: 'string' },
          description: 'Hosts to scan, e.g. "local", "wsl:Ubuntu", "ssh:ci@build-01". Default: this machine, every WSL distro and every host already in the registry.',
        },
        adopt: { type: 'boolean', description: 'Register found runners immediately (default: park them as pending)' },
        extraPaths: {
          type: 'array',
          items: { type: 'string' },
          description: 'Additional install directories to probe on every scanned host',
        },
      },
      additionalProperties: false,
    },
    output: stringOutput('Runner Watcher discover'),
    execute: async (args) => {
      const s = await session();
      const result = await s.discover({
        transports: args?.transports,
        adopt: args?.adopt,
        extraPaths: args?.extraPaths ?? [],
      });
      const a = result.association;
      const lines = [
        `scanned hosts: ${(args?.transports?.length ? args.transports : ['(default sweep)']).join(', ')}`,
        `candidates: ${result.candidates.length}  linked=${a.linked.length}  adopted=${a.adopted.length}  pending=${a.pending.length}  missing=${a.missing.length}`,
      ];
      if (result.candidates.length) {
        lines.push('', 'found:');
        for (const c of result.candidates) {
          lines.push(
            `- ${c.identity?.agentName ?? '-'}#${c.identity?.agentId ?? '-'}  ${c.path}  via=${c.via}  repo=${c.identity?.githubUrl ?? '-'}`,
          );
        }
      }
      for (const link of a.linked) {
        lines.push(`linked  ${link.runner.label}${link.moved ? ' (install dir changed)' : ''}`);
      }
      for (const runner of a.adopted) lines.push(`adopted ${runner.label}`);
      for (const runner of a.missing) lines.push(`missing ${runner.label} (not seen this pass; kept in the registry)`);
      for (const conflict of a.conflicts) {
        lines.push(`WARNING duplicate agent ${conflict.key}: ${conflict.ids.join(', ')} — remove one with runner_watcher_remove`);
      }
      for (const error of result.errors) lines.push(`error   ${error.transport}: ${error.message}`);
      if (a.pending.length && !result.adopted) {
        lines.push('', 'Call runner_watcher_adopt to register the pending candidates.');
      }
      return lines.join('\n');
    },
  });

  ctx.tools.register({
    name: 'runner_watcher_adopt',
    description: 'Register pending runners found by runner_watcher_discover. Pass ids/labels to choose, or omit to adopt all.',
    parameters: {
      type: 'object',
      properties: {
        selectors: { type: 'array', items: { type: 'string' }, description: 'Pending ids, labels or paths; omit for all' },
      },
      additionalProperties: false,
    },
    output: stringOutput('Runner Watcher adopt'),
    execute: async (args) => {
      const s = await session();
      const adopted = await s.adoptPending(args?.selectors ?? []);
      for (const r of adopted) {
        if (r?.id) removedRunnerIds.delete(r.id);
      }
      if (!adopted.length) return 'Nothing pending matches; run runner_watcher_discover first.';
      return ['adopted:', ...adopted.map((r) => `- ${r.id}  ${r.label}  ${r.transport.path}`), '', 'Run runner_watcher_collect to ingest job history.'].join('\n');
    },
  });

  ctx.tools.register({
    name: 'runner_watcher_collect',
    description:
      'Collect a fresh snapshot of every registered runner and ingest the jobs found in their _diag logs, then report the analysis for the window.',
    parameters: {
      type: 'object',
      properties: {
        hours: { type: 'number', description: 'Analysis window in hours (default from config)' },
        autoDiscover: { type: 'boolean', description: 'Run discovery first (default from config)' },
        writeDashboard: { type: 'boolean', description: 'Also refresh dashboard.html (default false)' },
      },
      additionalProperties: false,
    },
    output: stringOutput('Runner Watcher collect'),
    execute: async (args) => {
      const s = await session();
      const result = await s.collect({
        hours: args?.hours,
        autoDiscover: args?.autoDiscover,
        writeDashboardFile: args?.writeDashboard === true,
      });
      const lines = [
        `collected ${result.snapshot.collected} jobs from ${result.snapshot.runners.length} runner(s); store now holds ${result.stored.length}`,
      ];
      for (const runner of result.snapshot.runners) {
        lines.push(`  ${runner.label}: ${runner.state}${runner.error ? ` (${runner.error})` : ''}`);
      }
      lines.push('', fmtAnalysis(result.stats));
      if (result.dashboard) lines.push('', `dashboard: ${result.dashboard}`);
      return lines.join('\n');
    },
  });

  ctx.tools.register({
    name: 'runner_watcher_analyze',
    description:
      'Analyse stored job history without collecting: RPS (reliability/speed/efficiency/stability), per-runner and per-job-name breakdown, slowest and hardest jobs.',
    parameters: {
      type: 'object',
      properties: { hours: { type: 'number', description: 'Window in hours (default from config)' } },
      additionalProperties: false,
    },
    output: stringOutput('Runner Watcher analysis'),
    execute: async (args) => {
      const s = await session();
      const stats = await s.analyze({ hours: args?.hours });
      if (!stats.completed) {
        return `No completed jobs in the last ${stats.windowHours}h. Run runner_watcher_collect first.`;
      }
      return fmtAnalysis(stats);
    },
  });

  ctx.tools.register({
    name: 'runner_watcher_dashboard',
    description: 'Render the standalone HTML dashboard (interactive RPS trend, registry table, job tables) and return its path.',
    parameters: {
      type: 'object',
      properties: {
        hours: { type: 'number', description: 'Window in hours' },
        outFile: { type: 'string', description: 'Output path; defaults to <dataDir>/dashboard.html' },
        refreshSeconds: { type: 'number', description: 'Auto-refresh interval; 0 disables' },
      },
      additionalProperties: false,
    },
    output: stringOutput('Runner Watcher dashboard'),
    execute: async (args) => {
      const s = await session();
      const file = await s.dashboard({
        hours: args?.hours,
        outFile: args?.outFile,
        refreshSeconds: args?.refreshSeconds,
      });
      return `dashboard written to ${file}\nserved at ${DASHBOARD_PATH} while DSH web is running`;
    },
  });

  ctx.tools.register({
    name: 'runner_watcher_live',
    description:
      'Formatted real-time overview from GitHub Live + probe cache: runner states, active/queued jobs, recent workflow runs, persistent alerts, and API rate-limit quota.',
    parameters: {
      type: 'object',
      properties: {
        refresh: {
          type: 'boolean',
          description: 'Await a fresh GitHub Live sync before formatting (default false)',
        },
      },
      additionalProperties: false,
    },
    output: stringOutput('Runner Watcher live'),
    execute: async (args) => {
      await settingsStore.load();
      if (args?.refresh === true) {
        await githubLive.refresh({ forceDiscovery: false, includeExtraRepos: true });
      } else {
        githubLive.kick();
      }
      const status = await buildStatusPayload();
      return fmtLiveOverview(status);
    },
  });

  ctx.tools.register({
    name: 'runner_watcher_job_log',
    description:
      'Read redacted _diag worker/listener log tail for a self-hosted runner and/or GitHub failed job steps & error summary for AI root-cause diagnosis.',
    parameters: {
      type: 'object',
      properties: {
        runner: { type: 'string', description: 'Runner id, label, agent name, or install path' },
        repo: { type: 'string', description: 'GitHub repository (owner/repo) for GitHub job step inspection' },
        jobId: { type: 'number', description: 'GitHub Actions job ID (or workflow run ID) to inspect' },
        lines: { type: 'number', description: 'Tail line count for _diag logs (1..500, default 120)' },
      },
      additionalProperties: false,
    },
    output: stringOutput('Runner Watcher job log'),
    execute: async (args) => {
      const s = await session();
      const parts = [];
      let inferredRepo = args?.repo ? String(args.repo).trim() : '';

      if (args?.runner) {
        const target = s.findRunner(String(args.runner));
        if (!target) {
          return `No registered runner matches "${args.runner}".`;
        }
        if (!inferredRepo) {
          inferredRepo = repoOf(target.identity?.githubUrl) ?? '';
        }

        if (isGithubOnlyRunner(target)) {
          parts.push(
            `runner: ${target.label} (${target.id}) — github-only (no local/SSH transport bound for _diag logs)`,
          );
        } else {
          const logRes = await ops.readRunnerLogs(s, {
            id: target.id,
            lines: args?.lines ?? 120,
          });
          parts.push(`runner: ${logRes.label} (${logRes.id})  files=${logRes.files.length}  truncated=${logRes.truncated}`);
          // Put worker log first for job root-cause analysis, then listener log.
          const ordered = [...logRes.files].sort((a, b) => {
            if (a.kind === b.kind) return 0;
            return a.kind === 'worker' ? -1 : 1;
          });
          if (!ordered.length) {
            parts.push('  (no Runner_*.log or Worker_*.log files found in _diag)');
          } else {
            for (const f of ordered) {
              parts.push('', `--- ${f.name} (${f.kind}, ${f.lines.length} lines) ---`, ...f.lines);
            }
          }
        }

        // Also surface latest local failed job steps if available in store.
        const localJobs = (await s.jobs({ hours: settings.windowHours })).filter(
          (j) =>
            j.runner === target.label ||
            (target.identity?.agentName && j.runner === target.identity.agentName),
        );
        const failedJob = localJobs.find((j) => j.result === 'Failed' || (j.failed_steps ?? 0) > 0);
        if (failedJob) {
          parts.push(
            '',
            `latest local failed job: ${failedJob.name}  result=${failedJob.result}  dur=${formatDuration(failedJob.duration_sec)}  errors=${failedJob.err_count ?? 0}`,
          );
          for (const st of failedJob.steps ?? []) {
            parts.push(`  - [${st.result ?? st.state ?? '-'}] ${st.name} (${formatDuration(st.duration_sec)})`);
          }
        }
      }

      if (inferredRepo && args?.jobId != null) {
        try {
          const gh = await ops.fetchGithubJobOrRunJobs({
            repo: inferredRepo,
            jobId: args.jobId,
          });
          parts.push('', `github ${gh.kind} (${inferredRepo} #${args.jobId}): ${gh.jobs.length} job(s)`);
          for (const job of gh.jobs) {
            parts.push(
              `- ${job.name}  status=${job.status}  conclusion=${job.conclusion ?? '-'}  runner=${job.runner_name ?? '-'}${job.html_url ? `  ${job.html_url}` : ''}`,
            );
            const steps = Array.isArray(job.steps) ? job.steps : [];
            const failedSteps = steps.filter(
              (st) => st.conclusion === 'failure' || st.conclusion === 'timed_out' || st.conclusion === 'cancelled',
            );
            const showSteps = failedSteps.length ? failedSteps : steps;
            for (const st of showSteps) {
              parts.push(`    #${st.number ?? 0} [${st.conclusion || st.status || '-'}] ${st.name}`);
            }
          }
        } catch (err) {
          parts.push('', `github job lookup failed (${inferredRepo} #${args.jobId}): ${String(err?.message ?? err)}`);
        }
      }

      if (!parts.length) {
        const localJobs = await s.jobs({ hours: settings.windowHours });
        const failed = localJobs.filter((j) => j.result === 'Failed' || (j.failed_steps ?? 0) > 0).slice(0, 3);
        if (failed.length) {
          parts.push('Recent failed jobs (pass `runner` or `repo` + `jobId` for detailed logs):');
          for (const j of failed) {
            parts.push(`- ${j.runner}  ${j.name}  ${j.result}  ${j.started ?? '-'}  dur=${formatDuration(j.duration_sec)}`);
            for (const st of (j.steps ?? []).filter((x) => x.result && x.result !== 'Succeeded' && x.result !== 'Success')) {
              parts.push(`    [${st.result}] ${st.name}`);
            }
          }
        } else {
          return 'Pass `runner` (to read redacted _diag worker log tail) or `repo` + `jobId` (to inspect GitHub failed job steps).';
        }
      }

      return redactSecrets(parts.join('\n'));
    },
  });

  // The dashboard & APIs need a web server; headless profiles simply skip them.
  ctx.inject(['webServer'], (wctx) => {
    let liveRefreshing = false;
    const liveBackoff =
      typeof livestatus.createLiveBackoffTracker === 'function'
        ? livestatus.createLiveBackoffTracker()
        : undefined;

    const runAutoCollect = async () => {
      collectRunning = true;
      autoCollectCount += 1;
      lastAutoCollectAt = Date.now();
      try {
        const s = await session();
        await s.collect({ autoDiscover: false, writeDashboardFile: true });
      } catch {
        /* a failed pass keeps the previous store; the next tick retries */
      } finally {
        collectRunning = false;
      }
    };

    const refreshLive = async () => {
      if (liveRefreshing) return;
      liveRefreshing = true;
      let next = null;
      try {
        next = await livestatus.collectLiveStatus(
          await session(),
          liveBackoff ? { backoff: liveBackoff } : undefined,
        );
      } catch {
        /* keep the previous cache; the client does the same */
      } finally {
        liveRefreshing = false;
      }
      if (!next) return;
      const previous = liveCache;
      liveCache = next;
      if (!settings.autoCollectOnIdle) return;
      const completions = livestatus.detectBusyToIdle(previous.runners, next.runners);
      const allowed = livestatus.shouldAutoCollect({
        now: Date.now(),
        lastAt: lastAutoCollectAt,
        cooldownMs: settings.autoCollectCooldownSec * 1000,
        running: collectRunning,
        completions,
      });
      if (allowed) runAutoCollect();
    };

    let liveTimer = null;
    if (settings.liveIntervalSec > 0) {
      liveTimer = setInterval(refreshLive, Math.max(3, settings.liveIntervalSec) * 1000);
      liveTimer.unref?.();
    }

    const opsRouter = createOpsRouter({
      settingsStore,
      alertsEngine,
      ops,
      getSession: session,
      sendJson,
      readJsonBody,
    });

    const handler = async (req, res, peer) => {
      let isApiRoute = false;
      try {
        if (!isLoopback(req)) {
          sendJson(res, 403, { error: 'loopback access only' });
          return;
        }
        const peerCheck = validatePeer(peer);
        if (!peerCheck.ok) {
          sendJson(res, peerCheck.status, { error: peerCheck.error });
          return;
        }

        const url = new URL(req.url ?? '/', 'http://localhost');
        const route = url.pathname.slice(DASHBOARD_PATH.length).replace(/^\/+/, '');
        const method = String(req.method ?? 'GET').toUpperCase();

        if (route.startsWith('api/')) {
          isApiRoute = true;
          if (await opsRouter.handle({ route, method, url, req, res })) {
            return;
          }

          const hours = Number(url.searchParams.get('hours') ?? settings.windowHours);

          if (route === 'api/refresh') {
            if (method !== 'POST') {
              sendJson(res, 405, { error: 'method not allowed' }, { allow: 'POST' });
              return;
            }
            const payload = await readJsonBody(req);
            const forceDiscovery = payload?.forceDiscovery === true;
            const includeExtraRepos = payload?.includeExtraRepos !== false;
            await settingsStore.load();
            await Promise.all([
              githubLive.refresh({ forceDiscovery, includeExtraRepos }),
              payload?.refreshProbe !== false && settings.liveIntervalSec > 0 ? refreshLive() : Promise.resolve(),
            ]);
            sendJson(res, 200, await buildStatusPayload());
            return;
          }

          if (method !== 'GET' && method !== 'HEAD') {
            sendJson(res, 405, { error: 'method not allowed' }, { allow: 'GET, HEAD' });
            return;
          }

          let body;
          if (route === 'api/live') {
            body = {
              ...liveCache,
              autoCollect: {
                enabled: settings.autoCollectOnIdle === true,
                running: collectRunning,
                count: autoCollectCount,
                lastAt: lastAutoCollectAt ? new Date(lastAutoCollectAt).toISOString() : null,
              },
            };
          } else if (route === 'api/status') {
            githubLive.kick();
            body = await buildStatusPayload();
          } else if (route === 'api/analyze') {
            const s = await session();
            body = await s.analyze({ hours });
            if (url.searchParams.get('summary') === '1') {
              const {
                windowHours,
                completed,
                success_rate,
                rps,
                by_runner,
                window_jobs,
                running,
                success,
                failed,
              } = body;
              body = {
                windowHours,
                completed,
                success_rate,
                rps,
                by_runner,
                window_jobs,
                running,
                success,
                failed,
              };
            }
          } else if (route === 'api/registry') {
            const s = await session();
            body = { runners: s.listRunners(), pending: s.registry.pending ?? [] };
          } else if (route === 'api/jobs') {
            const s = await session();
            let jobs = filterWindow(await s.jobs({ hours }), hours);
            if (url.searchParams.get('latest') === '1') {
              const seen = new Map();
              for (const j of jobs) {
                if (!j.steps?.length) continue;
                const prev = seen.get(j.runner);
                if (!prev || String(j.started ?? '') > String(prev.started ?? '')) seen.set(j.runner, j);
              }
              jobs = [...seen.values()];
            }
            body = { jobs };
          } else if (route === 'api/insights') {
            const s = await session();
            const unbounded = !hours || hours >= 99999;
            body = buildInsights(await s.jobs({ hours: unbounded ? 0 : hours }), { hours });
          } else if (route === 'api/origin') {
            let origin = null;
            try {
              if (typeof wctx.webServer.getOrigin === 'function') {
                origin = wctx.webServer.getOrigin();
              }
            } catch {
              /* fallback to request host */
            }
            const host = req.headers?.host || '127.0.0.1';
            const protocol = wctx.webServer.protocol === 'https:' ? 'https:' : 'http:';
            body = { origin: origin || `${protocol}//${host}`, host };
          } else {
            sendJson(res, 404, { error: 'unknown route' });
            return;
          }

          sendJson(res, 200, body);
          return;
        }

        // The HTML view renders from the stored state, respecting settings.refreshSeconds.
        const s = await session();
        const file = await s.dashboard({
          hours: settings.windowHours,
          refreshSeconds: settings.refreshSeconds,
          liveIntervalSec: settings.liveIntervalSec,
        });
        const html = await fs.readFile(file, 'utf8');
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
        res.end(html);
      } catch (error) {
        const rawStatus = Number(error?.status);
        const status = Number.isInteger(rawStatus) && rawStatus >= 400 && rawStatus <= 599 ? rawStatus : 500;
        if (isApiRoute || (status >= 400 && status < 500)) {
          sendJson(res, status, { error: String(error?.message ?? error) });
          return;
        }
        res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' });
        res.end(`runner-watcher dashboard error: ${String(error?.message ?? error)}`);
      }
    };

    wctx.effect(
      () => wctx.webServer.register({ kind: 'prefix', path: DASHBOARD_PATH, auth: 'required', handler }),
      'runner-watcher: dashboard route',
    );
    wctx.effect(
      () => (liveTimer ? () => clearInterval(liveTimer) : undefined),
      'runner-watcher: live status timer',
    );
    ctx.logger?.info?.(`[runner-watcher] dashboard at ${DASHBOARD_PATH}`);
  });
}

export default { name, inject, apply };
