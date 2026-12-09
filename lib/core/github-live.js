/**
 * GitHub live state & RunnerGuard-parity polling engine.
 *
 * Designed for high responsiveness with minimal GitHub REST quota consumption:
 *
 *   - Direct HTTPS `fetch('https://api.github.com/...')` with bounded ETag
 *     (`If-None-Match` -> 304 zero-cost) cache (max 120 entries) and concurrency
 *     limit of 4 in-flight requests.
 *   - Multi-source token resolution: `config.githubToken` -> `GITHUB_TOKEN` ->
 *     `GH_TOKEN` -> `gh auth token` CLI fallback, with automatic 401 refresh
 *     retry and graceful degraded mode when no token is configured.
 *   - Full discovery (every 30m or on manual rescan): `/user`, `/user/orgs`
 *     org-level runners, paginated `/user/repos` (skipping archived/disabled),
 *     `pinnedRepos`, registered repos, plus up to 6 recent-7d active repos
 *     checked every 5m for GitHub-hosted runs.
 *   - Active & queued jobs tracking (both self-hosted and GitHub-hosted) with
 *     weighted step progress `(completed + (inProgress ? 0.45 : 0)) / total`,
 *     per-step statuses & durations, and latest 15 cross-repo recent runs.
 *   - Dynamic polling cadence: 15s when active/busy, 60s when idle, widened
 *     automatically when rate limit remaining is low.
 *   - 2-consecutive-poll debounced offline/recovery transition tracker.
 *   - Generic host-group inference (transport / OS / user `hostGroupRules`),
 *     built-in label stripping, and smart compact runner display titles.
 *
 * @module dsh-runner-watcher/core/github-live
 */

import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { identityKey, loadRegistry, saveRegistry } from './registry.js';

export const ACTIVE_INTERVAL_MS = 15_000;
export const IDLE_INTERVAL_MS = 60_000;
export const DISCOVERY_INTERVAL_MS = 30 * 60_000;
export const EXTRA_REPO_INTERVAL_MS = 5 * 60_000;
export const MAX_CONCURRENT_REQUESTS = 4;
export const MAX_ETAG_ENTRIES = 120;
export const MAX_RECENT_RUNS = 15;
export const MAX_ALERTS = 20;
export const LOW_RATE_LIMIT = 1000;
export const VERY_LOW_RATE_LIMIT = 300;
export const MIN_RATE_LIMIT = 50;

export const BUILTIN_LABELS = new Set([
  'self-hosted',
  'linux',
  'macos',
  'windows',
  'x64',
  'arm64',
  'arm',
]);

export const QUEUED_STATUSES = new Set(['queued', 'waiting', 'pending', 'requested']);
export const ACTIVE_RUN_STATUSES = new Set(['in_progress', 'queued', 'waiting', 'pending', 'requested']);

const API_BASE = 'https://api.github.com';
const REQUEST_TIMEOUT_MS = 12_000;
const NO_TOKEN_RETRY_MS = 5 * 60_000;

/** Run an async mapper over `items` with at most `limit` concurrent promises. */
export async function mapWithConcurrency(items, limit, worker) {
  const list = Array.isArray(items) ? items : [];
  if (!list.length) return [];
  const cap = Math.max(1, Math.min(Number(limit) || MAX_CONCURRENT_REQUESTS, list.length));
  const results = new Array(list.length);
  let nextIdx = 0;

  async function runOne() {
    while (nextIdx < list.length) {
      const idx = nextIdx;
      nextIdx += 1;
      results[idx] = await worker(list[idx], idx);
    }
  }

  await Promise.all(Array.from({ length: cap }, () => runOne()));
  return results;
}

/** Strip built-in GitHub runner labels, returning only custom labels. */
export function extractCustomLabels(labels) {
  if (!Array.isArray(labels)) return [];
  return labels
    .map((l) => (typeof l === 'string' ? l : l?.name))
    .filter((name) => typeof name === 'string' && name.trim().length > 0)
    .filter((name) => !BUILTIN_LABELS.has(name.toLowerCase()));
}

/** Infer OS string from runner metadata + labels. */
export function inferRunnerOS(rawOs, labels) {
  const cleaned = String(rawOs ?? '').trim();
  if (cleaned && cleaned.toLowerCase() !== 'unknown') return cleaned;
  const lower = new Set((labels ?? []).map((l) => String(l).toLowerCase()));
  if (lower.has('macos')) return 'macOS';
  if (lower.has('windows')) return 'Windows';
  if (lower.has('linux')) return 'Linux';
  return 'Linux';
}

function matchesRulePattern(pattern, haystack) {
  if (!pattern || !haystack) return false;
  if (pattern instanceof RegExp) return pattern.test(haystack);
  const raw = String(pattern).trim();
  if (!raw) return false;
  if (raw.startsWith('/') && raw.lastIndexOf('/') > 0) {
    const last = raw.lastIndexOf('/');
    try {
      const re = new RegExp(raw.slice(1, last), raw.slice(last + 1) || 'i');
      return re.test(haystack);
    } catch {
      /* fall through to substring match */
    }
  }
  return haystack.toLowerCase().includes(raw.toLowerCase());
}

/**
 * Infer a logical host group name from user rules, transport metadata, OS, or
 * runner naming prefix — completely generic with zero hardcoded personal hosts.
 */
export function inferHostGroup({ name = '', os: rawOs = '', labels = [], transport = null, hostGroupRules = [] } = {}) {
  const runnerName = String(name ?? '').trim();
  const labelNames = (labels ?? []).map((l) => (typeof l === 'string' ? l : String(l?.name ?? ''))).filter(Boolean);
  const transportHost = transport?.host ? String(transport.host).trim() : '';

  // 1) User-defined hostGroupRules take highest precedence.
  for (const rule of Array.isArray(hostGroupRules) ? hostGroupRules : []) {
    if (!rule?.group || !rule?.match) continue;
    const targets = [runnerName, transportHost, ...labelNames].filter(Boolean);
    if (targets.some((t) => matchesRulePattern(rule.match, t))) {
      return String(rule.group);
    }
  }

  // 2) Transport metadata (when the runner is also registered with an SSH/WSL/Docker host).
  if (transport && typeof transport === 'object') {
    if (transport.kind === 'ssh' && transportHost) {
      return transport.wslDistro ? `${transportHost} · WSL` : transportHost;
    }
    if (transport.kind === 'wsl' && transport.distro) {
      return `WSL · ${transport.distro}`;
    }
    if (transport.kind === 'docker' && transport.container) {
      return transport.host ? `${transport.host} · docker` : `docker · ${transport.container}`;
    }
  }

  // 3) Generic OS / label / naming heuristics.
  const lower = runnerName.toLowerCase();
  const osLower = String(rawOs ?? '').trim().toLowerCase();
  const labelSet = new Set(labelNames.map((l) => l.toLowerCase()));

  if (lower.includes('wsl') || labelSet.has('wsl')) return 'WSL';
  if (osLower === 'macos' || labelSet.has('macos') || /\bmac(?:os|book|mini|studio)?\b/i.test(runnerName)) {
    return 'macOS';
  }
  if (osLower === 'windows' || labelSet.has('windows')) {
    return 'Windows';
  }
  const prefix = runnerName.split('-')[0];
  if (prefix && prefix.length > 0 && prefix !== runnerName) {
    return prefix;
  }
  return String(rawOs ?? '').trim() || 'Other';
}

/**
 * Compact display title avoiding duplicate repo names when grouped by host.
 * Matches RunnerGuard's `compactRunnerTitle`.
 */
export function compactRunnerTitle(runnerName, scopeDisplayName, groupMode = 'byHost', hostGroup = '') {
  const name = String(runnerName ?? '');
  const scope = String(scopeDisplayName ?? '');
  if (groupMode === 'byRepo') {
    return hostGroup ? `${name} · ${hostGroup}` : name;
  }
  if (!scope) return name;
  const nameLower = name.toLowerCase();
  const cleanScope = scope.replace(/^@/, '').toLowerCase();
  const tokens = cleanScope.split(/[-_/.]+/).filter((t) => t.length >= 4);
  const alreadyMentions =
    tokens.length > 0
      ? tokens.some((tok) => nameLower.includes(tok))
      : cleanScope.length >= 2 && nameLower.includes(cleanScope);
  if (alreadyMentions) return name;
  return `${name} (${scope})`;
}

/** Weighted step progress formula matching RunnerGuard `ActiveJobRecord.progressFraction`. */
export function computeJobProgress(job) {
  const status = String(job?.status ?? '').toLowerCase();
  if (status === 'completed') return { fraction: 1.0, percent: 100 };
  if (QUEUED_STATUSES.has(status)) return { fraction: 0.0, percent: 0 };
  const steps = Array.isArray(job?.steps) ? job.steps : [];
  if (!steps.length) return { fraction: 0.08, percent: 8 };
  const completed = steps.filter((s) => s?.status === 'completed').length;
  const hasInProgress = steps.some((s) => s?.status === 'in_progress');
  const raw = (completed + (hasInProgress ? 0.45 : 0)) / steps.length;
  const fraction = Math.min(0.96, Math.max(0.06, raw));
  return { fraction, percent: Math.round(fraction * 100) };
}

function parseIsoMs(raw) {
  if (!raw) return null;
  const ms = Date.parse(String(raw));
  return Number.isFinite(ms) ? ms : null;
}

/** Normalize one GitHub job step into RunnerGuard + sidebar-compatible shape. */
export function normalizeStep(step, nowMs = Date.now()) {
  const status = String(step?.status ?? 'pending').toLowerCase();
  const conclusion = step?.conclusion ? String(step.conclusion).toLowerCase() : null;
  let state = 'pending';
  let result = null;

  if (status === 'in_progress') {
    state = 'in_progress';
  } else if (status === 'completed') {
    if (conclusion === 'failure' || conclusion === 'timed_out') {
      state = 'failed';
      result = 'Failed';
    } else if (conclusion === 'skipped') {
      state = 'skipped';
      result = 'Skipped';
    } else if (conclusion === 'cancelled') {
      state = 'cancelled';
      result = 'Cancelled';
    } else {
      state = 'completed';
      result = 'Succeeded';
    }
  }

  const startMs = parseIsoMs(step?.started_at);
  const endMs = parseIsoMs(step?.completed_at);
  let durationSec = null;
  if (startMs != null) {
    const refEnd = endMs ?? (status === 'in_progress' ? nowMs : null);
    if (refEnd != null) durationSec = Math.max(0, Math.round((refEnd - startMs) / 1000));
  }

  return {
    number: Number(step?.number ?? 0),
    name: String(step?.name ?? ''),
    status,
    conclusion,
    state,
    result,
    started_at: step?.started_at ?? null,
    completed_at: step?.completed_at ?? null,
    duration_sec: durationSec,
  };
}

/** Map a GitHub job + workflow run into a normalized ActiveJobRecord. */
export function mapActiveJob(
  job,
  run,
  repo,
  { knownRunnerNames = new Set(), knownRunnerIds = new Set(), selfHostedLabelPatterns = [], nowMs = Date.now() } = {},
) {
  const labels = Array.isArray(job?.labels) ? job.labels.map(String) : [];
  const labelLower = new Set(labels.map((l) => l.toLowerCase()));
  const runnerMatchesKnown =
    (job?.runner_name && knownRunnerNames.has(job.runner_name)) ||
    (job?.runner_id != null && knownRunnerIds.has(job.runner_id));
  const customPatternMatch = (selfHostedLabelPatterns ?? []).some((pat) =>
    labels.some((l) => matchesRulePattern(pat, l)),
  );
  const isSelfHosted = labelLower.has('self-hosted') || Boolean(runnerMatchesKnown) || customPatternMatch;

  const sortedSteps = [...(job?.steps ?? [])]
    .sort((a, b) => Number(a?.number ?? 0) - Number(b?.number ?? 0))
    .map((s) => normalizeStep(s, nowMs));

  const status = String(job?.status ?? 'queued').toLowerCase();
  const isQueued = QUEUED_STATUSES.has(status);
  const isInProgress = status === 'in_progress';
  const progress = computeJobProgress({ status, steps: sortedSteps });
  const currentStep = sortedSteps.find((s) => s.state === 'in_progress') ?? null;
  const completedCount = sortedSteps.filter((s) => s.status === 'completed').length;

  const startMs = parseIsoMs(job?.started_at ?? job?.created_at);
  const endMs = parseIsoMs(job?.completed_at);
  const elapsedSec = startMs != null ? Math.max(0, Math.round(((endMs ?? nowMs) - startMs) / 1000)) : null;

  const repoFullName = repo?.full_name ?? '';
  const repoShortName = repo?.name ?? repoFullName.split('/').pop() ?? '';
  const htmlUrl = job?.html_url || run?.html_url || (repoFullName ? `https://github.com/${repoFullName}/actions` : '');

  return {
    id: job?.id,
    run_id: job?.run_id ?? run?.id ?? null,
    repo_full_name: repoFullName,
    repo_short_name: repoShortName,
    workflow_name: run?.name || 'Workflow',
    run_number: Number(run?.run_number ?? 0),
    head_branch: run?.head_branch || '-',
    event: run?.event || '',
    actor_login: run?.actor?.login ?? null,
    job_name: job?.name || 'Job',
    status,
    conclusion: job?.conclusion ?? null,
    is_queued: isQueued,
    is_in_progress: isInProgress,
    is_self_hosted: isSelfHosted,
    runner_id: job?.runner_id ?? null,
    runner_name: job?.runner_name ?? null,
    labels,
    started_at: job?.started_at ?? null,
    completed_at: job?.completed_at ?? null,
    created_at: job?.created_at ?? null,
    elapsed_sec: elapsedSec,
    progress_fraction: progress.fraction,
    progress_percent: progress.percent,
    current_step: currentStep?.name ?? null,
    step_index: completedCount + (currentStep ? 1 : 0),
    step_total: sortedSteps.length,
    html_url: htmlUrl,
    steps: sortedSteps,
  };
}

/** Map a GitHub workflow run into a normalized RecentRunRecord. */
export function mapRecentRun(run, repo, { nowMs = Date.now() } = {}) {
  const repoFullName = repo?.full_name ?? '';
  const repoShortName = repo?.name ?? repoFullName.split('/').pop() ?? '';
  const status = String(run?.status ?? 'unknown').toLowerCase();
  const isActive = ACTIVE_RUN_STATUSES.has(status);
  const startMs = parseIsoMs(run?.run_started_at ?? run?.created_at);
  const endMs = isActive ? nowMs : parseIsoMs(run?.updated_at);
  const durationSec = startMs != null && endMs != null ? Math.max(0, Math.round((endMs - startMs) / 1000)) : null;

  return {
    id: run?.id,
    repo_full_name: repoFullName,
    repo_short_name: repoShortName,
    workflow_name: run?.name || 'Workflow',
    display_title: run?.display_title || run?.name || 'Workflow',
    run_number: Number(run?.run_number ?? 0),
    head_branch: run?.head_branch || '-',
    event: run?.event || '',
    status,
    conclusion: run?.conclusion ?? null,
    is_active: isActive,
    created_at: run?.created_at ?? null,
    updated_at: run?.updated_at ?? null,
    run_started_at: run?.run_started_at ?? null,
    duration_sec: durationSec,
    html_url: run?.html_url || (repoFullName ? `https://github.com/${repoFullName}/actions` : ''),
  };
}

/** Check whether an ActiveJobRecord belongs to a given runner record. */
export function jobMatchesRunner(job, runner) {
  if (!job || !runner) return false;
  const scopeKind = runner.scope?.kind ?? 'repo';
  if (scopeKind === 'repo') {
    const scopeFull = runner.scope?.full_name || repoOf(runner.identity?.githubUrl);
    if (scopeFull && job.repo_full_name && scopeFull.toLowerCase() !== job.repo_full_name.toLowerCase()) {
      return false;
    }
  }
  const runnerId = runner.github?.id ?? runner.identity?.agentId;
  if (job.runner_id != null && runnerId != null && Number(job.runner_id) === Number(runnerId)) {
    return true;
  }
  const runnerName = runner.github?.name ?? runner.identity?.agentName ?? runner.label;
  if (job.runner_name && runnerName && job.runner_name === runnerName) {
    return true;
  }
  return false;
}

/**
 * Offline / Recovery transition tracker with 2-consecutive-poll debounce.
 *
 * Matches RunnerGuard `checkRunnerTransitions`:
 *   - Initial poll establishes baseline; runners already offline at startup are
 *     marked alerted without firing a startup alert (so a later recovery WILL
 *     fire a recovery alert).
 *   - A runner going online -> offline increments its offline streak; only when
 *     streak >= 2 consecutive polls does it emit an `offline` alert.
 *   - When an alerted runner returns online, its streak resets to 0 and it
 *     emits a `recovered` alert.
 */
export function createTransitionTracker({ maxAlerts = MAX_ALERTS } = {}) {
  const knownRunners = new Map();
  const offlineStreaks = new Map();
  const alertedOfflineIds = new Set();
  const alerts = [];
  let hasInitialPoll = false;
  let seq = 0;

  return {
    update(runners, nowIso = new Date().toISOString()) {
      const emitted = [];
      if (!hasInitialPoll) {
        for (const r of runners ?? []) {
          knownRunners.set(r.id, r);
          if (!r.isOnline) alertedOfflineIds.add(r.id);
        }
        hasInitialPoll = true;
        return emitted;
      }

      for (const r of runners ?? []) {
        const prev = knownRunners.get(r.id);
        knownRunners.set(r.id, r);

        if (r.isOnline) {
          offlineStreaks.set(r.id, 0);
          if (alertedOfflineIds.delete(r.id)) {
            seq += 1;
            const alert = {
              id: `al_${seq}`,
              seq,
              kind: 'recovered',
              runner_id: r.id,
              runner_name: r.name,
              scope: r.scopeDisplayName ?? r.scope?.display_name ?? '',
              host_group: r.hostGroup ?? r.host_group ?? '',
              at: nowIso,
            };
            emitted.push(alert);
            alerts.unshift(alert);
          }
        } else {
          const wasOnline = prev?.isOnline ?? false;
          const prevStreak = offlineStreaks.get(r.id) ?? 0;
          if (wasOnline || prevStreak > 0) {
            const streak = prevStreak + 1;
            offlineStreaks.set(r.id, streak);
            if (streak >= 2 && !alertedOfflineIds.has(r.id)) {
              alertedOfflineIds.add(r.id);
              seq += 1;
              const alert = {
                id: `al_${seq}`,
                seq,
                kind: 'offline',
                runner_id: r.id,
                runner_name: r.name,
                scope: r.scopeDisplayName ?? r.scope?.display_name ?? '',
                host_group: r.hostGroup ?? r.host_group ?? '',
                at: nowIso,
              };
              emitted.push(alert);
              alerts.unshift(alert);
            }
          }
        }
      }

      if (alerts.length > maxAlerts) alerts.length = maxAlerts;
      return emitted;
    },
    getAlerts: () => [...alerts],
    getState: () => ({
      hasInitialPoll,
      offlineStreaks: Object.fromEntries(offlineStreaks),
      alertedOfflineIds: [...alertedOfflineIds],
    }),
  };
}

/** `https://github.com/owner/repo` -> `owner/repo` */
export function repoOf(url) {
  const m = /github\.com\/([^/]+\/[^/#?]+)/.exec(String(url ?? ''));
  return m ? m[1].replace(/\.git$/, '') : null;
}

/** Build GitHub scope metadata for a repo or org. */
export function buildScope({ kind = 'repo', fullName, shortName, login }) {
  if (kind === 'org') {
    const org = String(login || fullName || '');
    return {
      kind: 'org',
      key: `org:${org}`,
      full_name: org,
      display_name: `@${org}`,
      runners_url: `https://github.com/organizations/${org}/settings/actions/runners`,
      actions_url: `https://github.com/${org}`,
    };
  }
  const full = String(fullName || '');
  const short = String(shortName || full.split('/').pop() || full);
  return {
    kind: 'repo',
    key: `repo:${full}`,
    full_name: full,
    display_name: short,
    runners_url: `https://github.com/${full}/settings/actions/runners`,
    actions_url: `https://github.com/${full}/actions`,
  };
}

function defaultExecGhToken() {
  const home = os.homedir();
  const candidates = [
    'gh',
    path.join(home, '.local', 'bin', 'gh'),
    '/opt/homebrew/bin/gh',
    '/usr/local/bin/gh',
    '/usr/bin/gh',
  ];

  return new Promise((resolve) => {
    let idx = 0;
    const tryNext = () => {
      if (idx >= candidates.length) {
        resolve(null);
        return;
      }
      const bin = candidates[idx];
      idx += 1;
      execFile(bin, ['auth', 'token'], { timeout: 5000, windowsHide: true }, (err, stdout) => {
        if (!err) {
          const token = String(stdout ?? '').trim();
          if (token) {
            resolve(token);
            return;
          }
        }
        tryNext();
      });
    };
    tryNext();
  });
}

/**
 * Resolve a GitHub API token from:
 *   1. explicit `configToken`
 *   2. `env.GITHUB_TOKEN`
 *   3. `env.GH_TOKEN`
 *   4. `gh auth token` CLI fallback
 */
export async function resolveGithubToken({
  configToken = null,
  env = process.env,
  execToken = defaultExecGhToken,
} = {}) {
  const fromConfig = String(configToken ?? '').trim();
  if (fromConfig) return { token: fromConfig, source: 'config' };

  const fromGithubToken = String(env?.GITHUB_TOKEN ?? '').trim();
  if (fromGithubToken) return { token: fromGithubToken, source: 'GITHUB_TOKEN' };

  const fromGhToken = String(env?.GH_TOKEN ?? '').trim();
  if (fromGhToken) return { token: fromGhToken, source: 'GH_TOKEN' };

  try {
    const fromCli = String((await execToken()) ?? '').trim();
    if (fromCli) return { token: fromCli, source: 'gh-cli' };
  } catch {
    /* ignore CLI lookup errors */
  }

  return { token: null, source: null };
}

async function readJson(file, fallback) {
  try {
    return JSON.parse(await fs.readFile(file, 'utf8'));
  } catch {
    return fallback;
  }
}

async function writeJsonAtomic(file, value) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}.tmp`;
  await fs.writeFile(tmp, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
  await fs.rename(tmp, file);
}

async function statFile(file) {
  try {
    const st = await fs.stat(file);
    return { mtimeMs: st.mtimeMs, size: st.size };
  } catch {
    return null;
  }
}

function normalizeStringList(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  const seen = new Set();
  for (const item of list) {
    const value = item instanceof RegExp ? item : String(item ?? '').trim();
    if (!value) continue;
    const key = value instanceof RegExp ? `re:${value.toString()}` : value.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(value);
  }
  return out;
}

function normalizeHostGroupRules(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const rule of list) {
    if (!rule || typeof rule !== 'object') continue;
    const match = rule.match instanceof RegExp ? rule.match : String(rule.match ?? '').trim();
    const group = String(rule.group ?? '').trim();
    if (!match || !group) continue;
    out.push({ match, group });
  }
  return out;
}

/**
 * Semantic fingerprint of `last_state.json`, excluding poll heartbeat
 * timestamps so identical no-op polls skip redundant disk writes.
 */
function computeStateFingerprint(state) {
  if (!state || typeof state !== 'object') return '';
  const { ts: _ts, github_synced_at: _syncedAt, runners, ...rest } = state;
  const normalizedRunners = Array.isArray(runners)
    ? runners.map((r) => {
        if (!r || typeof r !== 'object') return r;
        if (!r.github || typeof r.github !== 'object') return r;
        const { synced_at: _rowSyncedAt, ...ghRest } = r.github;
        return { ...r, github: ghRest };
      })
    : [];
  return JSON.stringify({ ...rest, runners: normalizedRunners });
}

function blankState(entry, hostGroupRules) {
  const dir = entry.transport?.path || '';
  const repoFull = repoOf(entry.identity?.githubUrl);
  const scope = repoFull ? buildScope({ kind: 'repo', fullName: repoFull }) : null;
  const hostGroup = inferHostGroup({
    name: entry.identity?.agentName || entry.label,
    transport: entry.transport,
    hostGroupRules,
  });
  return {
    id: entry.id,
    label: entry.label,
    transport: entry.transport,
    source: dir,
    install_dir: dir,
    work_dir: dir ? `${dir}/_work` : '',
    diag_dir: dir ? `${dir}/_diag` : '',
    identity: entry.identity || {},
    scope,
    host_group: hostGroup,
    os: '',
    labels: [],
    custom_labels: [],
    unit: entry.unit || null,
    memory_current_bytes: 0,
    memory_peak_bytes: 0,
    cpu_usage_sec: 0,
    process_rss_bytes: 0,
    work_bytes: 0,
    processes: [],
    listener_running: false,
    worker_running: false,
    state: 'unknown',
    current_job: null,
    error: null,
  };
}

function toCurrentJobSummary(activeJob) {
  if (!activeJob) return null;
  return {
    id: activeJob.id,
    run_id: activeJob.run_id,
    name: activeJob.job_name,
    workflow_name: activeJob.workflow_name,
    run_number: activeJob.run_number,
    head_branch: activeJob.head_branch,
    started: activeJob.started_at ?? activeJob.created_at ?? null,
    elapsed_sec: activeJob.elapsed_sec,
    status: activeJob.status,
    is_queued: activeJob.is_queued,
    is_self_hosted: activeJob.is_self_hosted,
    progress_fraction: activeJob.progress_fraction,
    progress_percent: activeJob.progress_percent,
    run_url: activeJob.html_url,
    html_url: activeJob.html_url,
    current_step: activeJob.current_step ?? (activeJob.is_queued ? '排队中' : '执行中'),
    step_index: activeJob.step_index,
    step_total: activeJob.step_total,
    steps: activeJob.steps,
  };
}

/**
 * Create the GitHub live poller instance bound to one data directory.
 */
export function createGithubLive({
  dataDir,
  logger,
  config = {},
  fetchImpl = globalThis.fetch,
  execTokenImpl = defaultExecGhToken,
  env = process.env,
  now = () => Date.now(),
} = {}) {
  const statePath = path.join(dataDir, 'last_state.json');
  const discoveryCachePath = path.join(dataDir, '.github_discovery.json');
  const etagCachePath = path.join(dataDir, '.github_etag.json');
  let pinnedRepos = normalizeStringList(config.pinnedRepos).filter((s) => typeof s === 'string');
  let hostGroupRules = normalizeHostGroupRules(config.hostGroupRules);
  let selfHostedLabelPatterns = normalizeStringList(config.selfHostedLabelPatterns);
  const enabled = config.githubLive !== false;

  const etagCache = new Map(); // url -> { etag, data }
  let etagHydrated = false;
  let etagHydratePromise = null;
  let etagDirty = false;
  const tracker = createTransitionTracker();

  let cachedToken = null;
  let tokenSource = null;
  let lastNoTokenAt = 0;

  let accountLogin = null;
  let allRepos = [];
  let runnerRepos = [];
  let runnerOrgs = [];
  let extraActiveRepos = [];
  let lastDiscoveryAt = 0;
  let discoveryHydrated = false;
  let discoveryDirty = false;
  let lastExtraCheckAt = 0;
  let rateLimit = null;

  let cachedState = null;
  let lastStateDiskStat = null;
  let lastStateFingerprint = null;

  let latestSnapshot = {
    account_login: null,
    scanned_repo_count: 0,
    watched_repo_count: 0,
    active_jobs: [],
    recent_runs: [],
    alerts: [],
    rate_limit: null,
    fetched_at: null,
  };

  const info = {
    enabled,
    running: false,
    mode: enabled ? 'github+probe' : 'local-only',
    token_available: null,
    token_source: null,
    last_started: 0,
    last_synced_at: null,
    last_discovery_at: null,
    last_error: null,
    status_note: null,
    rate_remaining: null,
    rate_limit: null,
    rate_reset: null,
    interval_ms: IDLE_INTERVAL_MS,
    etag_entries: 0,
  };

  let inflightPromise = null;

  async function loadToken(forceRefresh = false) {
    if (!forceRefresh && cachedToken) return cachedToken;
    const resolved = await resolveGithubToken({
      configToken: config.githubToken,
      env,
      execToken: execTokenImpl,
    });
    cachedToken = resolved.token;
    tokenSource = resolved.source;
    info.token_available = Boolean(cachedToken);
    info.token_source = tokenSource;
    if (!cachedToken) {
      info.mode = 'local-only';
      info.status_note = '未检测到 GitHub Token（环境变量或 gh CLI），当前仅使用本地/SSH 探针';
      lastNoTokenAt = now();
    } else {
      info.mode = 'github+probe';
      info.status_note = null;
    }
    return cachedToken;
  }

  function recordRateLimit(headers) {
    if (!headers || typeof headers.get !== 'function') return;
    const limitRaw = headers.get('x-ratelimit-limit');
    const remRaw = headers.get('x-ratelimit-remaining');
    const resetRaw = headers.get('x-ratelimit-reset');
    if (limitRaw != null && remRaw != null) {
      const limit = Number(limitRaw);
      const remaining = Number(remRaw);
      if (Number.isFinite(limit) && Number.isFinite(remaining)) {
        const resetSec = Number(resetRaw);
        const resetAt = Number.isFinite(resetSec) && resetSec > 0 ? new Date(resetSec * 1000).toISOString() : null;
        rateLimit = { limit, remaining, reset_at: resetAt };
        info.rate_limit = limit;
        info.rate_remaining = remaining;
        info.rate_reset = resetAt;
      }
    }
  }

  function hydrateEtagCacheIfNeeded() {
    if (etagHydrated) return Promise.resolve();
    if (!etagHydratePromise) {
      etagHydratePromise = (async () => {
        const saved = await readJson(etagCachePath, null);
        if (saved && saved.version === 1 && Array.isArray(saved.entries)) {
          const recent = saved.entries.slice(-MAX_ETAG_ENTRIES);
          for (const entry of recent) {
            if (!Array.isArray(entry) || entry.length < 2) continue;
            const [url, payload] = entry;
            if (typeof url !== 'string' || !payload || typeof payload.etag !== 'string') continue;
            if (etagCache.has(url)) etagCache.delete(url);
            etagCache.set(url, { etag: payload.etag, data: payload.data });
          }
          while (etagCache.size > MAX_ETAG_ENTRIES) {
            etagCache.delete(etagCache.keys().next().value);
          }
          info.etag_entries = etagCache.size;
        }
        etagHydrated = true;
      })().catch(() => {
        etagHydrated = true;
      });
    }
    return etagHydratePromise;
  }

  async function persistEtagCacheIfDirty() {
    if (!etagDirty) return;
    etagDirty = false;
    const entries = [...etagCache.entries()].slice(-MAX_ETAG_ENTRIES);
    await writeJsonAtomic(etagCachePath, { version: 1, entries }).catch(() => {
      etagDirty = true;
    });
  }

  function setEtagCache(url, etag, data) {
    if (etagCache.has(url)) etagCache.delete(url);
    while (etagCache.size >= MAX_ETAG_ENTRIES) {
      const oldest = etagCache.keys().next().value;
      etagCache.delete(oldest);
    }
    etagCache.set(url, { etag, data });
    info.etag_entries = etagCache.size;
    etagDirty = true;
  }

  async function apiGet(apiPath, { useETag = true, allowForbiddenOrNotFound = false } = {}) {
    if (typeof fetchImpl !== 'function') {
      throw new Error('fetch is unavailable in this Node runtime');
    }
    const url = apiPath.startsWith('https://') ? apiPath : `${API_BASE}${apiPath}`;

    for (let attempt = 1; attempt <= 2; attempt += 1) {
      const token = await loadToken(attempt > 1);
      if (!token) return { missingToken: true, data: null };

      const headers = {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'dsh-runner-watcher',
      };
      const cached = useETag ? etagCache.get(url) : null;
      if (cached?.etag) headers['If-None-Match'] = cached.etag;

      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), REQUEST_TIMEOUT_MS);
      let res;
      try {
        res = await fetchImpl(url, { method: 'GET', headers, signal: ctrl.signal });
      } catch (err) {
        throw new Error(`GitHub API network error (${apiPath}): ${err?.message ?? err}`);
      } finally {
        clearTimeout(timer);
      }

      recordRateLimit(res.headers);

      if (res.status === 401 && attempt === 1) {
        cachedToken = null;
        continue;
      }

      if (res.status === 304 && cached) {
        return { missingToken: false, notModified: true, data: cached.data };
      }

      if (allowForbiddenOrNotFound && (res.status === 403 || res.status === 404)) {
        return { missingToken: false, data: null };
      }

      if (res.status < 200 || res.status >= 300) {
        let detail = '';
        try {
          detail = String(await res.text()).slice(0, 160);
        } catch {
          /* ignore */
        }
        throw new Error(`GitHub API HTTP ${res.status} on ${apiPath}${detail ? `: ${detail}` : ''}`);
      }

      const data = await res.json();
      const etag = res.headers?.get?.('etag');
      if (useETag && etag) {
        setEtagCache(url, etag, data);
      }
      return { missingToken: false, data };
    }

    throw new Error('GitHub API HTTP 401: authentication failed');
  }

  async function hydrateDiscoveryCacheIfEmpty() {
    if (discoveryHydrated || discoveryDirty || lastDiscoveryAt > 0) return;
    discoveryHydrated = true;
    const saved = await readJson(discoveryCachePath, null);
    if (!saved || typeof saved !== 'object') return;
    const age = now() - Number(saved.ts ?? 0);
    if (age >= 0 && age < DISCOVERY_INTERVAL_MS && Array.isArray(saved.runnerRepos)) {
      accountLogin = saved.accountLogin ?? accountLogin;
      runnerRepos = saved.runnerRepos;
      runnerOrgs = Array.isArray(saved.runnerOrgs) ? saved.runnerOrgs : [];
      extraActiveRepos = Array.isArray(saved.extraActiveRepos) ? saved.extraActiveRepos : [];
      allRepos = Array.from({ length: Number(saved.scannedRepoCount ?? runnerRepos.length) });
      lastDiscoveryAt = Number(saved.ts ?? 0);
      info.last_discovery_at = lastDiscoveryAt ? new Date(lastDiscoveryAt).toISOString() : null;
    }
  }

  async function discoverIfNeeded(registry, { force = false } = {}) {
    const effectiveForce = force || discoveryDirty;
    if (!effectiveForce) await hydrateDiscoveryCacheIfEmpty();
    const currentNow = now();
    if (
      !effectiveForce &&
      lastDiscoveryAt > 0 &&
      currentNow - lastDiscoveryAt < DISCOVERY_INTERVAL_MS &&
      (runnerRepos.length || runnerOrgs.length || allRepos.length)
    ) {
      return false;
    }

    const userRes = await apiGet('/user', { useETag: true, allowForbiddenOrNotFound: true });
    if (userRes.missingToken) return false;
    if (userRes.data?.login) accountLogin = userRes.data.login;

    const orgsRes = await apiGet('/user/orgs?per_page=100', { useETag: true, allowForbiddenOrNotFound: true });
    const orgs = Array.isArray(orgsRes.data) ? orgsRes.data : [];

    const fetchedRepos = [];
    for (let page = 1; page <= 3; page += 1) {
      const batchRes = await apiGet(
        `/user/repos?per_page=100&affiliation=owner,collaborator,organization_member&sort=pushed&page=${page}`,
        { useETag: true, allowForbiddenOrNotFound: true },
      );
      const batch = Array.isArray(batchRes.data) ? batchRes.data : [];
      fetchedRepos.push(...batch);
      if (batch.length < 100) break;
    }

    const activeRepos = fetchedRepos.filter((r) => r && !r.archived && !r.disabled && r.full_name);
    allRepos = activeRepos;

    // Probe repos for self-hosted runners with concurrency cap 4.
    const probedRepos = await mapWithConcurrency(activeRepos, MAX_CONCURRENT_REQUESTS, async (repo) => {
      try {
        const res = await apiGet(`/repos/${repo.full_name}/actions/runners?per_page=100`, {
          useETag: true,
          allowForbiddenOrNotFound: true,
        });
        return { repo, hasRunners: (res.data?.runners?.length ?? 0) > 0 };
      } catch {
        return { repo, hasRunners: false };
      }
    });

    const foundRunnerRepos = probedRepos.filter((x) => x.hasRunners).map((x) => x.repo);

    // Probe org-level runners with concurrency cap 4.
    const probedOrgs = await mapWithConcurrency(orgs, MAX_CONCURRENT_REQUESTS, async (org) => {
      if (!org?.login) return null;
      try {
        const res = await apiGet(`/orgs/${org.login}/actions/runners?per_page=100`, {
          useETag: true,
          allowForbiddenOrNotFound: true,
        });
        return (res.data?.runners?.length ?? 0) > 0 ? { login: org.login } : null;
      } catch {
        return null;
      }
    });
    const foundRunnerOrgs = probedOrgs.filter(Boolean);

    // Merge pinnedRepos + repos already present in the registry.
    const byFullName = new Map(foundRunnerRepos.map((r) => [r.full_name.toLowerCase(), r]));
    const activeByFull = new Map(activeRepos.map((r) => [r.full_name.toLowerCase(), r]));

    const extraTrackedNames = new Set(pinnedRepos);
    for (const entry of registry.runners ?? []) {
      const repoName = repoOf(entry.identity?.githubUrl);
      if (repoName) extraTrackedNames.add(repoName);
    }

    for (const full of extraTrackedNames) {
      const key = full.toLowerCase();
      if (byFullName.has(key)) continue;
      const existing = activeByFull.get(key);
      if (existing) {
        byFullName.set(key, existing);
      } else {
        const shortName = full.split('/').pop() || full;
        byFullName.set(key, { full_name: full, name: shortName, pushed_at: null });
      }
    }

    runnerRepos = [...byFullName.values()]
      .map((r) => ({ full_name: r.full_name, name: r.name || r.full_name.split('/').pop(), pushed_at: r.pushed_at ?? null }))
      .sort((a, b) => a.full_name.localeCompare(b.full_name, undefined, { sensitivity: 'base' }));
    runnerOrgs = foundRunnerOrgs.sort((a, b) => a.login.localeCompare(b.login));

    // Up to 6 recent-7d active non-self-hosted repos for GitHub-hosted runs.
    const runnerRepoSet = new Set(runnerRepos.map((r) => r.full_name.toLowerCase()));
    const cutoffMs = currentNow - 7 * 24 * 3600 * 1000;
    extraActiveRepos = activeRepos
      .filter((r) => {
        if (runnerRepoSet.has(r.full_name.toLowerCase())) return false;
        const pushedMs = parseIsoMs(r.pushed_at);
        return pushedMs != null && pushedMs >= cutoffMs;
      })
      .slice(0, 6)
      .map((r) => ({ full_name: r.full_name, name: r.name || r.full_name.split('/').pop(), pushed_at: r.pushed_at ?? null }));

    lastDiscoveryAt = currentNow;
    discoveryDirty = false;
    discoveryHydrated = true;
    info.last_discovery_at = new Date(currentNow).toISOString();

    await writeJsonAtomic(discoveryCachePath, {
      ts: currentNow,
      accountLogin,
      scannedRepoCount: activeRepos.length,
      runnerRepos,
      runnerOrgs,
      extraActiveRepos,
    }).catch(() => {});

    return true;
  }

  async function fetchRunsForRepo(repo, hasBusyRunner) {
    const runs = [];
    try {
      const recent = await apiGet(`/repos/${repo.full_name}/actions/runs?per_page=3`, {
        useETag: true,
        allowForbiddenOrNotFound: true,
      });
      if (Array.isArray(recent.data?.workflow_runs)) {
        runs.push(...recent.data.workflow_runs);
      }
    } catch {
      /* tolerate single-repo error */
    }

    const hasActiveInRecent = runs.some((r) => ACTIVE_RUN_STATUSES.has(String(r?.status ?? '').toLowerCase()));
    if (hasBusyRunner && !hasActiveInRecent) {
      try {
        const extra = await apiGet(`/repos/${repo.full_name}/actions/runs?status=in_progress&per_page=5`, {
          useETag: false,
          allowForbiddenOrNotFound: true,
        });
        if (Array.isArray(extra.data?.workflow_runs)) {
          runs.push(...extra.data.workflow_runs);
        }
      } catch {
        /* tolerate single-repo error */
      }
    }
    return runs;
  }

  async function syncOnce({ forceDiscovery = false, includeExtraRepos = false } = {}) {
    if (!enabled) {
      info.mode = 'local-only';
      return latestSnapshot;
    }

    const currentNow = now();
    const token = await loadToken(forceDiscovery);
    if (!token) return latestSnapshot;

    if (rateLimit && rateLimit.remaining < MIN_RATE_LIMIT) {
      const resetMs = parseIsoMs(rateLimit.reset_at);
      if (resetMs == null || resetMs > currentNow) {
        info.last_error = `GitHub API 额度不足（剩余 ${rateLimit.remaining}，${rateLimit.reset_at ?? '稍后'} 重置），暂停同步`;
        info.interval_ms = 180_000;
        return latestSnapshot;
      }
    }

    await hydrateEtagCacheIfNeeded();

    if (forceDiscovery) {
      if (etagCache.size > 0) etagDirty = true;
      etagCache.clear();
      info.etag_entries = 0;
    }

    try {
      const registry = await loadRegistry(dataDir);
      const ranDiscovery = await discoverIfNeeded(registry, { force: forceDiscovery });

      // 1) Fetch runners across runnerRepos + runnerOrgs (concurrency 4).
      const runnerTargets = [
        ...runnerRepos.map((repo) => ({
          kind: 'repo',
          scope: buildScope({ kind: 'repo', fullName: repo.full_name, shortName: repo.name }),
          apiPath: `/repos/${repo.full_name}/actions/runners?per_page=100`,
        })),
        ...runnerOrgs.map((org) => ({
          kind: 'org',
          scope: buildScope({ kind: 'org', login: org.login }),
          apiPath: `/orgs/${org.login}/actions/runners?per_page=100`,
        })),
      ];

      const runnerBatches = await mapWithConcurrency(runnerTargets, MAX_CONCURRENT_REQUESTS, async (target) => {
        try {
          const res = await apiGet(target.apiPath, { useETag: true, allowForbiddenOrNotFound: true });
          return (res.data?.runners ?? []).map((r) => ({ raw: r, scope: target.scope }));
        } catch {
          return [];
        }
      });

      // Build transport lookup from registry so hostGroup inference can use SSH/WSL host metadata.
      const transportByKey = new Map();
      const transportByName = new Map();
      for (const entry of registry.runners ?? []) {
        const ghUrl = entry.identity?.githubUrl;
        const agentId = entry.identity?.agentId;
        if (ghUrl && agentId != null) transportByKey.set(`${ghUrl.toLowerCase()}#${agentId}`, entry.transport);
        const agentName = entry.identity?.agentName || entry.label;
        if (agentName) transportByName.set(agentName, entry.transport);
      }

      const ghRunners = [];
      for (const batch of runnerBatches) {
        for (const { raw, scope } of batch) {
          const labelNames = (raw.labels ?? []).map((l) => (typeof l === 'string' ? l : l?.name)).filter(Boolean);
          const osName = inferRunnerOS(raw.os, labelNames);
          const githubUrl =
            scope.kind === 'org' ? `https://github.com/${scope.full_name}` : `https://github.com/${scope.full_name}`;
          const transport =
            transportByKey.get(`${githubUrl.toLowerCase()}#${raw.id}`) ?? transportByName.get(raw.name) ?? null;
          const hostGroup = inferHostGroup({
            name: raw.name,
            os: osName,
            labels: labelNames,
            transport,
            hostGroupRules,
          });
          ghRunners.push({
            id: `${scope.key}#${raw.id}`,
            runnerId: raw.id,
            name: raw.name,
            os: osName,
            status: String(raw.status ?? 'offline').toLowerCase(),
            isOnline: String(raw.status ?? '').toLowerCase() === 'online',
            isBusy: Boolean(raw.busy),
            labels: labelNames,
            customLabels: extractCustomLabels(labelNames),
            scope,
            scopeDisplayName: scope.display_name,
            githubUrl,
            hostGroup,
          });
        }
      }

      // 2) Determine repos to poll for workflow runs.
      const shouldCheckExtra =
        includeExtraRepos ||
        forceDiscovery ||
        lastExtraCheckAt === 0 ||
        currentNow - lastExtraCheckAt >= EXTRA_REPO_INTERVAL_MS;

      const reposToPoll = [...runnerRepos];
      if (shouldCheckExtra && extraActiveRepos.length) {
        reposToPoll.push(...extraActiveRepos);
        lastExtraCheckAt = currentNow;
      }

      const busyRepoNames = new Set(
        ghRunners
          .filter((r) => r.isBusy && r.scope.kind === 'repo')
          .map((r) => r.scope.full_name.toLowerCase()),
      );

      const runBatches = await mapWithConcurrency(reposToPoll, MAX_CONCURRENT_REQUESTS, async (repo) => {
        const runs = await fetchRunsForRepo(repo, busyRepoNames.has(repo.full_name.toLowerCase()));
        return { repo, runs };
      });

      const allRecentRuns = [];
      const activeRunsToInspect = [];
      for (const { repo, runs } of runBatches) {
        const seenRunIds = new Set();
        for (const run of runs) {
          if (!run?.id || seenRunIds.has(run.id)) continue;
          seenRunIds.add(run.id);
          const rec = mapRecentRun(run, repo, { nowMs: currentNow });
          allRecentRuns.push(rec);
          if (rec.is_active) activeRunsToInspect.push({ repo, run });
        }
      }

      // 3) Inspect jobs for ALL active runs (self-hosted + GitHub-hosted) with concurrency 4.
      const knownRunnerNames = new Set(ghRunners.map((r) => r.name));
      const knownRunnerIds = new Set(ghRunners.map((r) => r.runnerId));
      let activeJobs = [];
      if (activeRunsToInspect.length) {
        const jobBatches = await mapWithConcurrency(activeRunsToInspect, MAX_CONCURRENT_REQUESTS, async (item) => {
          try {
            const res = await apiGet(
              `/repos/${item.repo.full_name}/actions/runs/${item.run.id}/jobs?per_page=30`,
              { useETag: true, allowForbiddenOrNotFound: true },
            );
            return (res.data?.jobs ?? [])
              .filter((job) => String(job?.status ?? '').toLowerCase() !== 'completed')
              .map((job) =>
                mapActiveJob(job, item.run, item.repo, {
                  knownRunnerNames,
                  knownRunnerIds,
                  selfHostedLabelPatterns,
                  nowMs: currentNow,
                }),
              );
          } catch {
            return [];
          }
        });
        activeJobs = jobBatches.flat();
      }

      // Sort outputs deterministically (matching RunnerGuard).
      ghRunners.sort((a, b) => {
        if (a.hostGroup !== b.hostGroup) return a.hostGroup.localeCompare(b.hostGroup);
        if (a.isBusy !== b.isBusy) return a.isBusy ? -1 : 1;
        if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
        if (a.scope.display_name !== b.scope.display_name) {
          return a.scope.display_name.localeCompare(b.scope.display_name);
        }
        return a.name.localeCompare(b.name);
      });

      activeJobs.sort((a, b) => {
        if (a.is_self_hosted !== b.is_self_hosted) return a.is_self_hosted ? -1 : 1;
        if (a.is_in_progress !== b.is_in_progress) return a.is_in_progress ? -1 : 1;
        const ta = parseIsoMs(a.started_at ?? a.created_at) ?? 0;
        const tb = parseIsoMs(b.started_at ?? b.created_at) ?? 0;
        return tb - ta;
      });

      allRecentRuns.sort((a, b) => {
        const ta = parseIsoMs(a.updated_at ?? a.created_at) ?? 0;
        const tb = parseIsoMs(b.updated_at ?? b.created_at) ?? 0;
        return tb - ta;
      });
      const recentRuns = allRecentRuns.slice(0, MAX_RECENT_RUNS);

      const nowIso = new Date(currentNow).toISOString();

      // 4) Run 2-poll debounced offline/recovery transition tracker.
      tracker.update(ghRunners, nowIso);

      // 5) Dynamic polling cadence: 15s when active/busy, 60s when idle; widen if rate limit low.
      const hasActive = activeJobs.length > 0 || ghRunners.some((r) => r.isBusy);
      let nextInterval = hasActive ? ACTIVE_INTERVAL_MS : IDLE_INTERVAL_MS;
      if (rateLimit) {
        if (rateLimit.remaining < VERY_LOW_RATE_LIMIT) nextInterval = Math.max(nextInterval, 180_000);
        else if (rateLimit.remaining < LOW_RATE_LIMIT) nextInterval = Math.max(nextInterval, IDLE_INTERVAL_MS);
      }
      info.interval_ms = nextInterval;

      // 6) On discovery passes, register newly discovered GitHub-only runners (cross-repo safe).
      if (ranDiscovery && ghRunners.length) {
        const knownKeys = new Set(
          (registry.runners ?? []).map((r) => identityKey(r.identity, r.transport, r.transport?.path)),
        );
        const knownByRepoAndName = new Set(
          (registry.runners ?? []).map(
            (r) => `${String(r.identity?.githubUrl ?? '').toLowerCase()}#${String(r.identity?.agentName ?? r.label).toLowerCase()}`,
          ),
        );
        let changed = false;
        for (const g of ghRunners) {
          const idObj = { agentId: g.runnerId, agentName: g.name, githubUrl: g.githubUrl };
          const key = identityKey(idObj, { kind: 'local', path: '' }, '');
          const repoNameKey = `${g.githubUrl.toLowerCase()}#${g.name.toLowerCase()}`;
          if (knownKeys.has(key) || knownByRepoAndName.has(repoNameKey)) continue;
          registry.runners.push({
            id: `rn_gh_${g.scope.full_name.replace(/\W+/g, '_')}_${g.runnerId}`,
            label: g.name,
            transport: { kind: 'local', path: '' },
            identity: idObj,
            enabled: false,
            addedBy: 'github-scan',
            addedAt: nowIso,
            lastSeenAt: nowIso,
            tags: ['github-only'],
            state: 'present',
          });
          knownKeys.add(key);
          knownByRepoAndName.add(repoNameKey);
          changed = true;
        }
        if (changed) await saveRegistry(dataDir, registry);
      }

      // 7) Merge GitHub live state into in-memory `cachedState` and persist
      //    `<dataDir>/last_state.json` only when semantic state changed.
      const diskStat = await statFile(statePath);
      const diskChanged =
        !cachedState ||
        !diskStat ||
        !lastStateDiskStat ||
        diskStat.mtimeMs !== lastStateDiskStat.mtimeMs ||
        diskStat.size !== lastStateDiskStat.size;

      let state;
      if (diskChanged) {
        const fromDisk = await readJson(statePath, { ts: null, runners: [] });
        state = fromDisk && typeof fromDisk === 'object' ? fromDisk : { ts: null, runners: [] };
        lastStateFingerprint = diskStat ? computeStateFingerprint(state) : null;
      } else {
        state = structuredClone(cachedState);
      }
      state.runners = Array.isArray(state.runners) ? state.runners : [];

      const byId = new Map(state.runners.map((r) => [r.id, r]));
      for (const entry of registry.runners ?? []) {
        if (!byId.has(entry.id)) {
          const blank = blankState(entry, hostGroupRules);
          state.runners.push(blank);
          byId.set(entry.id, blank);
        } else {
          const existing = byId.get(entry.id);
          existing.transport = existing.transport ?? entry.transport;
          existing.identity = { ...(entry.identity ?? {}), ...(existing.identity ?? {}) };
        }
      }
      const registeredIds = new Set((registry.runners ?? []).map((r) => r.id));
      state.runners = state.runners.filter((r) => registeredIds.has(r.id));

      // Match each GitHub runner to a state row (prefer exact githubUrl+agentId, then githubUrl+name, then name).
      const ghByRepoId = new Map(ghRunners.map((g) => [`${g.githubUrl.toLowerCase()}#${g.runnerId}`, g]));
      const ghByRepoName = new Map(ghRunners.map((g) => [`${g.githubUrl.toLowerCase()}#${g.name.toLowerCase()}`, g]));
      const ghByName = new Map();
      for (const g of ghRunners) {
        const k = g.name.toLowerCase();
        if (!ghByName.has(k)) ghByName.set(k, g);
      }

      const matchedGhIds = new Set();
      for (const row of state.runners) {
        const ghUrl = String(row.identity?.githubUrl ?? '').toLowerCase();
        const agentId = row.identity?.agentId;
        const agentName = String(row.identity?.agentName ?? row.label ?? '').toLowerCase();
        const g =
          (ghUrl && agentId != null ? ghByRepoId.get(`${ghUrl}#${agentId}`) : null) ??
          (ghUrl && agentName ? ghByRepoName.get(`${ghUrl}#${agentName}`) : null) ??
          (agentName ? ghByName.get(agentName) : null);

        if (!g) {
          // Keep local-only runner's computed host_group / scope fresh.
          const rFull = repoOf(row.identity?.githubUrl);
          if (!row.scope && rFull) row.scope = buildScope({ kind: 'repo', fullName: rFull });
          row.host_group = inferHostGroup({
            name: row.identity?.agentName || row.label,
            os: row.os,
            labels: row.labels,
            transport: row.transport,
            hostGroupRules,
          });
          continue;
        }

        matchedGhIds.add(g.id);
        row.scope = g.scope;
        row.host_group = g.hostGroup;
        row.os = g.os;
        row.labels = g.labels;
        row.custom_labels = g.customLabels;
        row.github = {
          id: g.runnerId,
          name: g.name,
          status: g.status,
          busy: g.isBusy,
          repo: g.scope.full_name,
          scope_kind: g.scope.kind,
          synced_at: nowIso,
        };

        const matchedJob = activeJobs.find((j) => jobMatchesRunner(j, row)) ?? null;
        if (!g.isOnline) {
          row.state = 'offline';
          row.listener_running = false;
          row.worker_running = false;
          row.current_job = null;
        } else {
          row.listener_running = true;
          row.worker_running = g.isBusy;
          row.state = g.isBusy ? 'busy' : 'idle';
          if (g.isBusy && matchedJob) {
            row.current_job = toCurrentJobSummary(matchedJob);
          } else if (!g.isBusy) {
            row.current_job = null;
          }
        }
      }

      // Also include any GitHub runners not yet in the registry (e.g. non-discovery poll right after a runner was added on GitHub).
      for (const g of ghRunners) {
        if (matchedGhIds.has(g.id)) continue;
        const synthetic = {
          id: `rn_gh_${g.scope.full_name.replace(/\W+/g, '_')}_${g.runnerId}`,
          label: g.name,
          transport: { kind: 'local', path: '' },
          source: '',
          install_dir: '',
          work_dir: '',
          diag_dir: '',
          identity: { agentId: g.runnerId, agentName: g.name, githubUrl: g.githubUrl },
          scope: g.scope,
          host_group: g.hostGroup,
          os: g.os,
          labels: g.labels,
          custom_labels: g.customLabels,
          unit: null,
          memory_current_bytes: 0,
          memory_peak_bytes: 0,
          cpu_usage_sec: 0,
          process_rss_bytes: 0,
          work_bytes: 0,
          processes: [],
          listener_running: g.isOnline,
          worker_running: g.isOnline && g.isBusy,
          state: !g.isOnline ? 'offline' : g.isBusy ? 'busy' : 'idle',
          current_job: null,
          error: null,
          github: {
            id: g.runnerId,
            name: g.name,
            status: g.status,
            busy: g.isBusy,
            repo: g.scope.full_name,
            scope_kind: g.scope.kind,
            synced_at: nowIso,
          },
        };
        const matchedJob = activeJobs.find((j) => jobMatchesRunner(j, synthetic)) ?? null;
        if (g.isOnline && g.isBusy && matchedJob) synthetic.current_job = toCurrentJobSummary(matchedJob);
        state.runners.push(synthetic);
      }

      latestSnapshot = {
        account_login: accountLogin,
        scanned_repo_count: allRepos.length || runnerRepos.length,
        watched_repo_count: reposToPoll.length,
        active_jobs: activeJobs,
        recent_runs: recentRuns,
        alerts: tracker.getAlerts(),
        rate_limit: rateLimit,
        fetched_at: nowIso,
      };

      state.ts = nowIso;
      state.github_synced_at = nowIso;
      state.account_login = latestSnapshot.account_login;
      state.scanned_repo_count = latestSnapshot.scanned_repo_count;
      state.watched_repo_count = latestSnapshot.watched_repo_count;
      state.active_jobs = latestSnapshot.active_jobs;
      state.recent_runs = latestSnapshot.recent_runs;
      state.alerts = latestSnapshot.alerts;
      state.rate_limit = latestSnapshot.rate_limit;

      const nextFingerprint = computeStateFingerprint(state);
      cachedState = state;
      if (lastStateFingerprint === null || nextFingerprint !== lastStateFingerprint || !diskStat) {
        await writeJsonAtomic(statePath, state);
        lastStateDiskStat = await statFile(statePath);
        lastStateFingerprint = nextFingerprint;
      } else {
        lastStateDiskStat = diskStat;
      }

      info.last_synced_at = nowIso;
      info.last_error = null;
      return latestSnapshot;
    } finally {
      await persistEtagCacheIfDirty();
    }
  }

  function runSync(opts = {}) {
    if (inflightPromise && !opts.forceDiscovery) return inflightPromise;
    info.running = true;
    info.last_started = now();
    const p = syncOnce(opts)
      .catch((err) => {
        info.last_error = String(err?.message ?? err);
        logger?.warn?.(`[runner-watcher] github sync failed: ${info.last_error}`);
        return latestSnapshot;
      })
      .finally(() => {
        info.running = false;
        if (inflightPromise === p) inflightPromise = null;
      });
    inflightPromise = p;
    return p;
  }

  function updateRuntimeConfig(patch = {}) {
    if (!patch || typeof patch !== 'object') {
      return {
        pinnedRepos: [...pinnedRepos],
        hostGroupRules: hostGroupRules.map((r) => ({ ...r })),
        selfHostedLabelPatterns: [...selfHostedLabelPatterns],
      };
    }
    let changed = false;
    if (patch.pinnedRepos !== undefined) {
      const nextPinned = normalizeStringList(patch.pinnedRepos).filter((s) => typeof s === 'string');
      if (JSON.stringify(pinnedRepos) !== JSON.stringify(nextPinned)) {
        pinnedRepos = nextPinned;
        discoveryDirty = true;
        lastDiscoveryAt = 0;
        changed = true;
        const existingSet = new Set(runnerRepos.map((r) => r.full_name.toLowerCase()));
        for (const full of pinnedRepos) {
          const k = full.toLowerCase();
          if (!existingSet.has(k)) {
            runnerRepos.push({ full_name: full, name: full.split('/').pop() || full, pushed_at: null });
            existingSet.add(k);
          }
        }
        runnerRepos.sort((a, b) => a.full_name.localeCompare(b.full_name, undefined, { sensitivity: 'base' }));
      }
    }
    if (patch.hostGroupRules !== undefined) {
      hostGroupRules = normalizeHostGroupRules(patch.hostGroupRules);
      changed = true;
      if (cachedState && Array.isArray(cachedState.runners)) {
        for (const row of cachedState.runners) {
          row.host_group = inferHostGroup({
            name: row.github?.name || row.identity?.agentName || row.label,
            os: row.os,
            labels: row.labels,
            transport: row.transport,
            hostGroupRules,
          });
        }
      }
    }
    if (patch.selfHostedLabelPatterns !== undefined) {
      selfHostedLabelPatterns = normalizeStringList(patch.selfHostedLabelPatterns);
      changed = true;
      const recomputeJobSelfHosted = (job) => {
        if (!job || typeof job !== 'object') return;
        const labels = Array.isArray(job.labels) ? job.labels.map(String) : [];
        const labelLower = new Set(labels.map((l) => l.toLowerCase()));
        const customMatch = selfHostedLabelPatterns.some((pat) => labels.some((l) => matchesRulePattern(pat, l)));
        const knownRunner = Boolean(
          cachedState?.runners?.some(
            (r) =>
              (job.runner_id != null && (r.github?.id === job.runner_id || r.identity?.agentId === job.runner_id)) ||
              (job.runner_name &&
                (r.github?.name === job.runner_name ||
                  r.identity?.agentName === job.runner_name ||
                  r.label === job.runner_name)),
          ),
        );
        job.is_self_hosted = labelLower.has('self-hosted') || knownRunner || customMatch;
      };
      for (const job of latestSnapshot.active_jobs ?? []) recomputeJobSelfHosted(job);
      for (const job of cachedState?.active_jobs ?? []) recomputeJobSelfHosted(job);
    }
    if (changed) {
      lastStateFingerprint = null;
    }
    return {
      pinnedRepos: [...pinnedRepos],
      hostGroupRules: hostGroupRules.map((r) => ({ ...r })),
      selfHostedLabelPatterns: [...selfHostedLabelPatterns],
    };
  }

  return {
    /** Start a background sync if due. Never awaits GitHub. */
    kick() {
      if (!enabled) return;
      if (info.running) return;
      const currentNow = now();
      if (info.token_available === false && currentNow - lastNoTokenAt < NO_TOKEN_RETRY_MS) return;
      if (currentNow - info.last_started < info.interval_ms) return;
      runSync({ forceDiscovery: false, includeExtraRepos: false });
    },
    /** Explicit manual refresh / full repository rescan (awaited by POST /api/refresh). */
    async refresh({ forceDiscovery = false, includeExtraRepos = true } = {}) {
      if (!enabled) return latestSnapshot;
      if (inflightPromise && !forceDiscovery) return inflightPromise;
      if (inflightPromise && forceDiscovery) {
        await inflightPromise.catch(() => {});
      }
      if (forceDiscovery) {
        lastNoTokenAt = 0;
        cachedToken = null;
      }
      return runSync({ forceDiscovery, includeExtraRepos });
    },
    /** Return the in-memory merged state or `null` if not yet hydrated. */
    getCachedState() {
      return cachedState ? structuredClone(cachedState) : null;
    },
    /** Hot-apply pinned repos, host group rules, and self-hosted label patterns without restart. */
    updateRuntimeConfig,
    info: () => ({ ...info }),
    snapshot: () => ({ ...latestSnapshot }),
    statePath,
    etagCachePath,
    syncOnce,
    _etagCache: etagCache,
    _tracker: tracker,
  };
}
