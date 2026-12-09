/**
 * Persistent unified alerts engine (`<dataDir>/alerts.json`, max 50 items).
 *
 * Absorbs GitHub Live `offline` / `recovered` transition alerts and evaluates
 * four operational rules against live runner & job telemetry:
 *   - `queue_stuck`:   queued job waiting >= `queueStuckMin` minutes
 *   - `job_hung`:      in-progress job >= `Math.max(900, (p95 || 900) * hungJobMultiplier)` sec
 *   - `work_dir_full`: runner `_work` size >= `workDirMaxGb * 1024^3` bytes
 *   - `restart_spike`: systemd restart delta or count >= `restartSpikeThreshold`
 *
 * Deduplicates by active condition key + cooldown and sends best-effort
 * non-blocking webhook POST notifications when `alerts.webhookUrl` is configured.
 *
 * @module dsh-runner-watcher/core/alerts-engine
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { DEFAULT_RUNTIME_SETTINGS, validateWebhookUrl } from './settings.js';
import { compactObject, formatBytes } from './util.js';

export const MAX_PERSISTED_ALERTS = 50;
export const DEFAULT_COOLDOWN_MS = 30 * 60_000;
export const WEBHOOK_TIMEOUT_MS = 5_000;

const MAX_SEEN_GITHUB_KEYS = 200;
const BYTES_PER_GB = 1024 * 1024 * 1024;
const QUEUED_STATUSES = new Set(['queued', 'waiting', 'pending', 'requested']);

async function writeJsonAtomic(file, value) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.${Math.random().toString(16).slice(2, 8)}.tmp`;
  await fs.writeFile(tmp, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
  await fs.rename(tmp, file);
}

function parseIsoMs(raw) {
  if (!raw) return null;
  const ms = Date.parse(String(raw));
  return Number.isFinite(ms) ? ms : null;
}

function defaultGithubAlertMessage(raw) {
  const name = raw.runner_name || raw.runner_id || 'runner';
  const scopeSuffix = raw.scope ? ` (${raw.scope})` : '';
  if (raw.kind === 'recovered') {
    return `Runner "${name}" recovered online${scopeSuffix}`;
  }
  return `Runner "${name}" went offline${scopeSuffix}`;
}

function normalizePersistedAlert(raw, fallbackSeq) {
  if (!raw || typeof raw !== 'object') return null;
  const kind = String(raw.kind ?? '');
  if (!kind) return null;
  const seq = Number.isFinite(Number(raw.seq)) ? Number(raw.seq) : fallbackSeq;
  const severity =
    raw.severity === 'info' || raw.severity === 'warn' || raw.severity === 'error'
      ? raw.severity
      : kind === 'recovered'
        ? 'info'
        : kind === 'queue_stuck' || kind === 'work_dir_full'
          ? 'warn'
          : 'error';
  return compactObject({
    id: String(raw.id || `al_${seq}`),
    seq,
    kind,
    severity,
    message: String(raw.message || defaultGithubAlertMessage(raw)),
    runner_id: raw.runner_id != null && raw.runner_id !== '' ? String(raw.runner_id) : undefined,
    runner_name: raw.runner_name != null && raw.runner_name !== '' ? String(raw.runner_name) : undefined,
    job_id: raw.job_id != null && raw.job_id !== '' ? raw.job_id : undefined,
    scope: raw.scope != null && raw.scope !== '' ? String(raw.scope) : undefined,
    host_group: raw.host_group != null && raw.host_group !== '' ? String(raw.host_group) : undefined,
    at: String(raw.at || new Date().toISOString()),
  });
}

function lookupJobP95(p95ByJobName, jobName) {
  if (!p95ByJobName || !jobName) return null;
  const raw =
    p95ByJobName instanceof Map
      ? p95ByJobName.get(jobName)
      : typeof p95ByJobName === 'object'
        ? p95ByJobName[jobName]
        : null;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/**
 * Create the persistent alerts engine for one `dataDir`.
 */
export function createAlertsEngine({
  dataDir,
  getSettings = () => DEFAULT_RUNTIME_SETTINGS,
  fetchImpl = globalThis.fetch,
  now = () => Date.now(),
  cooldownMs = DEFAULT_COOLDOWN_MS,
  maxAlerts = MAX_PERSISTED_ALERTS,
  logger = null,
} = {}) {
  const alertsPath = path.join(dataDir, 'alerts.json');

  let alerts = [];
  let seq = 0;
  let clearedAt = null;
  let loaded = false;
  let loadPromise = null;

  const seenGithubKeys = new Set();
  const activeConditionAt = new Map(); // conditionKey -> lastEmittedMs
  const lastRestartsByRunner = new Map(); // runnerKey -> last observed n_restarts
  const lastAlertedRestarts = new Map(); // runnerKey -> n_restarts at last alert
  const pendingWebhooks = new Set();

  function rememberGithubKey(key) {
    seenGithubKeys.add(key);
    while (seenGithubKeys.size > MAX_SEEN_GITHUB_KEYS) {
      const oldest = seenGithubKeys.values().next().value;
      seenGithubKeys.delete(oldest);
    }
  }

  async function persist() {
    await writeJsonAtomic(alertsPath, {
      version: 1,
      seq,
      cleared_at: clearedAt,
      seen_github_keys: [...seenGithubKeys],
      alerts: alerts.slice(0, maxAlerts),
    });
  }

  async function load(force = false) {
    if (loaded && !force) return [...alerts];
    if (loadPromise && !force) return loadPromise;
    loadPromise = (async () => {
      try {
        const text = await fs.readFile(alertsPath, 'utf8');
        const parsed = JSON.parse(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);
        if (Array.isArray(parsed)) {
          alerts = parsed
            .map((item, idx) => normalizePersistedAlert(item, parsed.length - idx))
            .filter(Boolean)
            .slice(0, maxAlerts);
          seq = alerts.reduce((max, a) => Math.max(max, Number(a.seq) || 0), 0);
        } else if (parsed && typeof parsed === 'object') {
          const rawList = Array.isArray(parsed.alerts) ? parsed.alerts : [];
          alerts = rawList
            .map((item, idx) => normalizePersistedAlert(item, rawList.length - idx))
            .filter(Boolean)
            .slice(0, maxAlerts);
          const maxSeqInAlerts = alerts.reduce((max, a) => Math.max(max, Number(a.seq) || 0), 0);
          seq = Math.max(Number(parsed.seq) || 0, maxSeqInAlerts);
          clearedAt = typeof parsed.cleared_at === 'string' ? parsed.cleared_at : null;
          seenGithubKeys.clear();
          if (Array.isArray(parsed.seen_github_keys)) {
            for (const k of parsed.seen_github_keys.slice(-MAX_SEEN_GITHUB_KEYS)) {
              if (typeof k === 'string' && k) seenGithubKeys.add(k);
            }
          }
        }
      } catch {
        alerts = [];
        seq = 0;
        clearedAt = null;
      }
      loaded = true;
      return [...alerts];
    })();
    try {
      return await loadPromise;
    } finally {
      loadPromise = null;
    }
  }

  function sendWebhookBestEffort(webhookUrl, alert) {
    if (!webhookUrl || typeof fetchImpl !== 'function') return;
    let safeUrl;
    try {
      safeUrl = validateWebhookUrl(webhookUrl);
    } catch {
      return;
    }
    if (!safeUrl) return;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), WEBHOOK_TIMEOUT_MS);
    timer.unref?.();

    const text = `[${String(alert.severity || 'info').toUpperCase()}] ${alert.kind}: ${alert.message}`;
    const task = Promise.resolve()
      .then(() =>
        fetchImpl(safeUrl, {
          method: 'POST',
          headers: {
            'content-type': 'application/json; charset=utf-8',
            'user-agent': 'dsh-runner-watcher',
          },
          body: JSON.stringify({ text, alert }),
          signal: controller.signal,
          redirect: 'error',
        }),
      )
      .catch((err) => {
        logger?.warn?.(`[runner-watcher] webhook delivery failed: ${String(err?.message ?? err)}`);
      })
      .finally(() => {
        clearTimeout(timer);
        pendingWebhooks.delete(task);
      });

    pendingWebhooks.add(task);
  }

  function pushAlert(fields, webhookUrl, emittedList) {
    seq += 1;
    const alert = compactObject({
      id: `al_${seq}`,
      seq,
      kind: fields.kind,
      severity: fields.severity,
      message: fields.message,
      runner_id: fields.runner_id != null && fields.runner_id !== '' ? String(fields.runner_id) : undefined,
      runner_name: fields.runner_name != null && fields.runner_name !== '' ? String(fields.runner_name) : undefined,
      job_id: fields.job_id != null && fields.job_id !== '' ? fields.job_id : undefined,
      scope: fields.scope != null && fields.scope !== '' ? String(fields.scope) : undefined,
      host_group: fields.host_group != null && fields.host_group !== '' ? String(fields.host_group) : undefined,
      at: fields.at,
    });
    alerts.unshift(alert);
    if (alerts.length > maxAlerts) alerts.length = maxAlerts;
    emittedList.push(alert);
    sendWebhookBestEffort(webhookUrl, alert);
    return alert;
  }

  function isSuppressed(key, nowMs) {
    const last = activeConditionAt.get(key);
    if (last == null) return false;
    return nowMs - last < cooldownMs;
  }

  /**
   * Absorb GitHub Live `offline` / `recovered` alerts and evaluate operational
   * rules (`queue_stuck`, `job_hung`, `work_dir_full`, `restart_spike`).
   *
   * @returns {Promise<{ alerts: Array, emitted: Array }>}
   */
  async function evaluate({
    runners = [],
    activeJobs = [],
    githubAlerts = [],
    p95ByJobName = null,
    overallP95 = null,
    nowMs = now(),
  } = {}) {
    if (!loaded) await load();

    const currentSettings = getSettings?.() ?? DEFAULT_RUNTIME_SETTINGS;
    const cfg = {
      ...DEFAULT_RUNTIME_SETTINGS.alerts,
      ...(currentSettings?.alerts ?? {}),
    };
    const queueStuckMin = Number(cfg.queueStuckMin) > 0 ? Number(cfg.queueStuckMin) : 5;
    const hungJobMultiplier = Number(cfg.hungJobMultiplier) >= 1 ? Number(cfg.hungJobMultiplier) : 2;
    const workDirMaxGb = Number(cfg.workDirMaxGb) > 0 ? Number(cfg.workDirMaxGb) : 20;
    const restartSpikeThreshold = Number(cfg.restartSpikeThreshold) >= 1 ? Number(cfg.restartSpikeThreshold) : 3;
    const webhookUrl = String(cfg.webhookUrl ?? '').trim();

    const nowIso = new Date(nowMs).toISOString();
    const clearedMs = parseIsoMs(clearedAt);
    const emitted = [];

    // 1) Absorb GitHub offline/recovered transition alerts (chronological order).
    const ghList = Array.isArray(githubAlerts) ? [...githubAlerts].reverse() : [];
    for (const raw of ghList) {
      if (!raw || (raw.kind !== 'offline' && raw.kind !== 'recovered')) continue;
      const fp = `gh:${raw.kind}:${raw.runner_id ?? raw.runner_name ?? ''}:${raw.at ?? ''}`;
      if (seenGithubKeys.has(fp)) continue;
      const rawMs = parseIsoMs(raw.at);
      if (clearedMs != null && rawMs != null && rawMs <= clearedMs) {
        rememberGithubKey(fp);
        continue;
      }
      rememberGithubKey(fp);
      pushAlert(
        {
          kind: raw.kind,
          severity: raw.kind === 'offline' ? 'error' : 'info',
          message: raw.message || defaultGithubAlertMessage(raw),
          runner_id: raw.runner_id,
          runner_name: raw.runner_name,
          scope: raw.scope,
          host_group: raw.host_group,
          at: raw.at || nowIso,
        },
        webhookUrl,
        emitted,
      );
    }

    const currentlyActiveKeys = new Set();

    // 2) Evaluate queue_stuck & job_hung against active/queued jobs.
    const queueThresholdSec = queueStuckMin * 60;
    for (const job of Array.isArray(activeJobs) ? activeJobs : []) {
      if (!job || typeof job !== 'object') continue;
      const status = String(job.status ?? '').toLowerCase();
      const isQueued = job.is_queued === true || QUEUED_STATUSES.has(status);
      const isInProgress = job.is_in_progress === true || status === 'in_progress';
      const jobKeyPart = job.id != null ? String(job.id) : `${job.repo_full_name ?? ''}:${job.job_name ?? ''}`;
      const scope = job.repo_short_name || job.repo_full_name || undefined;

      if (isQueued) {
        const createdMs = parseIsoMs(job.created_at ?? job.started_at);
        const waitSec =
          createdMs != null
            ? Math.max(0, (nowMs - createdMs) / 1000)
            : Number.isFinite(Number(job.elapsed_sec))
              ? Number(job.elapsed_sec)
              : null;
        if (waitSec != null && waitSec >= queueThresholdSec) {
          const condKey = `queue_stuck:${jobKeyPart}`;
          currentlyActiveKeys.add(condKey);
          if (!isSuppressed(condKey, nowMs)) {
            activeConditionAt.set(condKey, nowMs);
            const waitMin = Math.round((waitSec / 60) * 10) / 10;
            pushAlert(
              {
                kind: 'queue_stuck',
                severity: 'warn',
                message: `Queued job "${job.job_name || 'Job'}"${scope ? ` (${scope})` : ''} stuck for ${waitMin}m (>= ${queueStuckMin}m)`,
                job_id: job.id,
                runner_id: job.runner_id != null ? String(job.runner_id) : undefined,
                runner_name: job.runner_name || undefined,
                scope,
                at: nowIso,
              },
              webhookUrl,
              emitted,
            );
          }
        }
      }

      if (isInProgress) {
        const startedMs = parseIsoMs(job.started_at ?? job.created_at);
        const runSec =
          startedMs != null
            ? Math.max(0, (nowMs - startedMs) / 1000)
            : Number.isFinite(Number(job.elapsed_sec))
              ? Number(job.elapsed_sec)
              : null;
        const jobP95 = lookupJobP95(p95ByJobName, job.job_name);
        const baseP95 = jobP95 ?? (Number.isFinite(Number(overallP95)) && Number(overallP95) > 0 ? Number(overallP95) : 900);
        const hungThresholdSec = Math.max(900, baseP95 * hungJobMultiplier);
        if (runSec != null && runSec >= hungThresholdSec) {
          const condKey = `job_hung:${jobKeyPart}`;
          currentlyActiveKeys.add(condKey);
          if (!isSuppressed(condKey, nowMs)) {
            activeConditionAt.set(condKey, nowMs);
            const runMin = Math.round(runSec / 60);
            const thrMin = Math.round(hungThresholdSec / 60);
            pushAlert(
              {
                kind: 'job_hung',
                severity: 'error',
                message: `Job "${job.job_name || 'Job'}"${scope ? ` (${scope})` : ''} running ${runMin}m (>= hung threshold ${thrMin}m)`,
                job_id: job.id,
                runner_id: job.runner_id != null ? String(job.runner_id) : undefined,
                runner_name: job.runner_name || undefined,
                scope,
                at: nowIso,
              },
              webhookUrl,
              emitted,
            );
          }
        }
      }
    }

    // 3) Evaluate work_dir_full & restart_spike against runner snapshots.
    const maxWorkBytes = workDirMaxGb * BYTES_PER_GB;
    for (const runner of Array.isArray(runners) ? runners : []) {
      if (!runner || typeof runner !== 'object') continue;
      const runnerKey = String(runner.id ?? runner.label ?? '');
      if (!runnerKey) continue;
      const runnerName = runner.label || runner.identity?.agentName || runnerKey;
      const scope = runner.scope?.display_name || runner.scope?.full_name || undefined;
      const hostGroup = runner.host_group || undefined;

      const workBytes = Number(runner.work_bytes ?? 0);
      if (Number.isFinite(workBytes) && workBytes >= maxWorkBytes) {
        const condKey = `work_dir_full:${runnerKey}`;
        currentlyActiveKeys.add(condKey);
        if (!isSuppressed(condKey, nowMs)) {
          activeConditionAt.set(condKey, nowMs);
          pushAlert(
            {
              kind: 'work_dir_full',
              severity: 'warn',
              message: `Runner "${runnerName}" _work directory reached ${formatBytes(workBytes)} (limit ${workDirMaxGb} GB)`,
              runner_id: runner.id,
              runner_name: runnerName,
              scope,
              host_group: hostGroup,
              at: nowIso,
            },
            webhookUrl,
            emitted,
          );
        }
      }

      const restarts = Number(runner.n_restarts ?? 0);
      if (Number.isFinite(restarts) && restarts >= 0) {
        const prev = lastRestartsByRunner.get(runnerKey);
        lastRestartsByRunner.set(runnerKey, restarts);
        const delta = prev != null ? Math.max(0, restarts - prev) : 0;
        const lastAlerted = lastAlertedRestarts.get(runnerKey);
        const newSpike = lastAlerted != null && restarts - lastAlerted >= restartSpikeThreshold;

        if (delta >= restartSpikeThreshold || restarts >= restartSpikeThreshold) {
          const condKey = `restart_spike:${runnerKey}`;
          currentlyActiveKeys.add(condKey);
          if (!isSuppressed(condKey, nowMs) || newSpike) {
            activeConditionAt.set(condKey, nowMs);
            lastAlertedRestarts.set(runnerKey, restarts);
            const detail = delta >= restartSpikeThreshold ? `+${delta} restarts (total ${restarts})` : `${restarts} restarts`;
            pushAlert(
              {
                kind: 'restart_spike',
                severity: 'error',
                message: `Runner "${runnerName}" restart spike detected: ${detail} (threshold ${restartSpikeThreshold})`,
                runner_id: runner.id,
                runner_name: runnerName,
                scope,
                host_group: hostGroup,
                at: nowIso,
              },
              webhookUrl,
              emitted,
            );
          }
        } else if (restarts < restartSpikeThreshold) {
          lastAlertedRestarts.delete(runnerKey);
        }
      }
    }

    // Remove resolved conditions so a future recurrence fires immediately.
    for (const key of [...activeConditionAt.keys()]) {
      if (!currentlyActiveKeys.has(key)) {
        activeConditionAt.delete(key);
      }
    }

    if (emitted.length > 0) {
      await persist();
    }

    return { alerts: [...alerts], emitted };
  }

  async function clear() {
    if (!loaded) await load();
    alerts = [];
    clearedAt = new Date(now()).toISOString();
    await persist();
    return { ok: true };
  }

  async function flushWebhooks() {
    if (!pendingWebhooks.size) return;
    await Promise.allSettled([...pendingWebhooks]);
  }

  return {
    alertsPath,
    load,
    evaluate,
    clear,
    flushWebhooks,
    getAlerts: () => [...alerts],
  };
}
