/**
 * Snapshot collection.
 *
 * One pass over the registry produces:
 *   - a live snapshot per runner (state, cgroup memory/CPU, processes, sizes)
 *   - the jobs found in that runner's `_diag` directory
 *
 * Everything goes through a transport, so the same code reads a local install,
 * a WSL install and a remote SSH install.
 * @module dsh-runner-watcher/core/collect
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { discoverOnTransport, readRunnerConfig } from './discover.js';
import { attachWorkers, parseListenerJobs, parseWorkerLog, RUNNER_NAME_RE, WORKER_NAME_RE } from './parse.js';
import { createTransportPool, describeTransport, normalizeTransportSpec, shq } from './transport.js';
import { isoOrNull, pathInCommand } from './util.js';

export const DEFAULT_LIMITS = { runnerLogs: 40, workerLogs: 400 };
const COLLECT_CACHE_VERSION = 1;

export function collectCachePath(dataDir) {
  return path.join(dataDir, '.collect_cache.json');
}

async function loadCollectCache(dataDir) {
  if (!dataDir) return null;
  try {
    const raw = JSON.parse(await fs.readFile(collectCachePath(dataDir), 'utf8'));
    if (raw && raw.version === COLLECT_CACHE_VERSION && raw.runners && typeof raw.runners === 'object') {
      return raw;
    }
  } catch {
    /* missing or corrupt cache: start fresh */
  }
  return { version: COLLECT_CACHE_VERSION, runners: {} };
}

async function saveCollectCache(dataDir, cache) {
  if (!dataDir || !cache) return;
  const file = collectCachePath(dataDir);
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}.tmp`;
  await fs.writeFile(tmp, `${JSON.stringify(cache)}\n`, 'utf8');
  await fs.rename(tmp, file);
}

function hasValidStat(entry) {
  return (
    entry != null &&
    typeof entry.size === 'number' &&
    Number.isFinite(entry.size) &&
    typeof entry.mtimeMs === 'number' &&
    Number.isFinite(entry.mtimeMs) &&
    entry.mtimeMs > 0
  );
}

async function listDiagEntries(transport, diagDir) {
  if (typeof transport.readDirWithStats === 'function') {
    const entries = await transport.readDirWithStats(diagDir);
    if (Array.isArray(entries)) return entries;
  }
  const names = await transport.readDir(diagDir);
  return (names ?? []).map((name) => ({ name, size: null, mtimeMs: null }));
}

function compareByName(a, b) {
  return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
}

const SYSTEMD_FIELDS = [
  'Id',
  'Description',
  'ActiveState',
  'SubState',
  'UnitFileState',
  'MainPID',
  'MemoryCurrent',
  'MemoryPeak',
  'CPUUsageNSec',
  'NRestarts',
  'ActiveEnterTimestamp',
  'Result',
];

/** `systemctl show` output -> plain object. */
export function parseSystemdShow(text) {
  const out = {};
  for (const line of String(text ?? '').split('\n')) {
    const idx = line.indexOf('=');
    if (idx <= 0) continue;
    out[line.slice(0, idx)] = line.slice(idx + 1);
  }
  return out;
}

/**
 * systemd reports unset counters as `[not set]` or as an unsigned sentinel
 * near 2^64; both mean "no value", not "18 exabytes".
 */
export function parseCounter(value) {
  if (value == null) return 0;
  const text = String(value).trim();
  if (!text || text.startsWith('[')) return 0;
  const n = Number(text);
  if (!Number.isFinite(n) || n < 0 || n > 2 ** 62) return 0;
  return n;
}

/** Parse one `ps -eo pid,etime,pcpu,pmem,rss,vsz,args` line. */
export function parsePsLine(line) {
  const m = /^\s*(\d+)\s+(\S+)\s+([\d.]+)\s+([\d.]+)\s+(\d+)\s+(\d+)\s+(.+)$/.exec(line);
  if (!m) return null;
  return {
    pid: Number(m[1]),
    etime: m[2],
    cpu_pct: Number(m[3]),
    mem_pct: Number(m[4]),
    rss_kb: Number(m[5]),
    vsz_kb: Number(m[6]),
    cmd: m[7],
  };
}

/** The last job started but not yet finished in a listener log. */
export function currentJobFromListener(text) {
  let lastStart = null;
  let lastEnd = null;
  for (const line of String(text ?? '').split('\n')) {
    const s = /(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})Z: Running job: (.+?)\s*$/.exec(line);
    if (s) lastStart = { started: isoOrNull(`${s[1]}Z`), name: s[2] };
    const e = /(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})Z: Job (.+) completed with result: \w+\s*$/.exec(line);
    if (e) lastEnd = { finished: isoOrNull(`${e[1]}Z`) };
  }
  if (lastStart && (!lastEnd || lastStart.started > lastEnd.finished)) return lastStart;
  return null;
}

async function listProcesses(transport) {
  // macOS (BSD ps) 不支持 --no-headers 选项，使用 sed 1d 去掉表头，同时兼容 Linux / macOS
  const r = await transport.runScript('ps -eo pid,etime,pcpu,pmem,rss,vsz,args 2>/dev/null | sed 1d');
  return r.stdout
    .split('\n')
    .map(parsePsLine)
    .filter(Boolean);
}

async function resolveUnit(transport, runner, agentName) {
  if (runner.unit) return runner.unit;
  if (!agentName) return null;
  const r = await transport.runScript(
    `ls -1 /etc/systemd/system/actions.runner.*.${shq(agentName)}.service 2>/dev/null | head -1`,
  );
  const found = r.stdout.trim();
  return found ? path.posix.basename(found) : null;
}

async function guardedDirSize(transport, dir, { skipWorkSize = false, dirSizeTimeoutMs = 5000 } = {}) {
  if (skipWorkSize) return 0;
  const timeoutMs = Math.max(500, Number(dirSizeTimeoutMs ?? 5000));
  let timer;
  try {
    return await Promise.race([
      Promise.resolve(transport.dirSize(dir, { timeoutMs })).catch(() => 0),
      new Promise((resolve) => {
        timer = setTimeout(() => resolve(0), timeoutMs + 500);
        timer.unref?.();
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function collectOne(
  transport,
  runner,
  { limits, now, skipWorkSize = false, dirSizeTimeoutMs = 5000, getProcesses = null, runnerCache = null },
) {
  const spec = normalizeTransportSpec(runner.transport);
  const installDir = spec.path;
  const identity = (await readRunnerConfig(transport, installDir)) ?? runner.identity ?? {};
  const workFolder = identity.workFolder ?? '_work';
  const joiner = transport.isLocal && process.platform === 'win32' ? path.win32.join : path.posix.join;
  const diagDir = joiner(installDir, '_diag');
  const workDir = joiner(installDir, workFolder);

  const [unit, processes, workBytes, diagEntries] = await Promise.all([
    resolveUnit(transport, runner, identity.agentName),
    getProcesses ? getProcesses() : listProcesses(transport),
    guardedDirSize(transport, workDir, { skipWorkSize, dirSizeTimeoutMs }),
    listDiagEntries(transport, diagDir),
  ]);

  let show = {};
  if (unit && !(transport.isLocal && process.platform === 'win32')) {
    const args = SYSTEMD_FIELDS.map((f) => `-p ${f}`).join(' ');
    const r = await transport.runScript(`systemctl show --no-pager ${args} -- ${shq(unit)} 2>/dev/null`);
    show = parseSystemdShow(r.stdout);
  }

  const mine = processes.filter((p) => pathInCommand(installDir, p.cmd));
  const listenerProcs = mine.filter((p) => p.cmd.includes('Runner.Listener'));
  const workerProcs = mine.filter((p) => p.cmd.includes('Runner.Worker'));
  const processRss = mine.reduce((sum, p) => sum + p.rss_kb * 1024, 0);

  const runnerEntries = diagEntries.filter((e) => RUNNER_NAME_RE.test(e.name)).sort(compareByName).slice(-limits.runnerLogs);
  const workerEntries = diagEntries.filter((e) => WORKER_NAME_RE.test(e.name)).sort(compareByName).slice(-limits.workerLogs);

  const prevFiles = runnerCache?.files && typeof runnerCache.files === 'object' ? runnerCache.files : null;
  const nextFiles = {};
  let cacheDirty = false;

  const runnerPlan = runnerEntries.map((entry, idx) => {
    const isNewest = idx === runnerEntries.length - 1;
    const prev = prevFiles?.[entry.name];
    const statOk = hasValidStat(entry);
    const cacheHit = Boolean(
      !isNewest &&
        prev &&
        prev.kind === 'listener' &&
        Array.isArray(prev.jobs) &&
        statOk &&
        prev.size === entry.size &&
        prev.mtimeMs === entry.mtimeMs,
    );
    return { entry, fullPath: joiner(diagDir, entry.name), isNewest, prev, statOk, cacheHit };
  });

  const workerPlan = workerEntries.map((entry, idx) => {
    const isNewest = idx === workerEntries.length - 1;
    const prev = prevFiles?.[entry.name];
    const statOk = hasValidStat(entry);
    const cacheHit = Boolean(
      !isNewest &&
        prev &&
        prev.kind === 'worker' &&
        prev.detail &&
        typeof prev.detail === 'object' &&
        statOk &&
        prev.size === entry.size &&
        prev.mtimeMs === entry.mtimeMs,
    );
    return { entry, fullPath: joiner(diagDir, entry.name), isNewest, prev, statOk, cacheHit };
  });

  const pathsToRead = [
    ...runnerPlan.filter((item) => !item.cacheHit).map((item) => item.fullPath),
    ...workerPlan.filter((item) => !item.cacheHit).map((item) => item.fullPath),
  ];

  // 单次批量获取需要读取的日志内容（跳过未变更的历史日志文件）
  const allTextsMap = pathsToRead.length ? await transport.readTexts(pathsToRead) : new Map();
  const sourceLabel = transport.describe();

  let newestListenerText = '';
  const allListenerJobs = [];
  for (const item of runnerPlan) {
    if (item.cacheHit) {
      for (const cachedJob of item.prev.jobs) {
        allListenerJobs.push({ ...cachedJob, runner: runner.label, source: sourceLabel });
      }
      nextFiles[item.entry.name] = item.prev;
      continue;
    }
    const text = allTextsMap.get(item.fullPath);
    if (!text) continue;
    if (item.isNewest) newestListenerText = text;
    const parsedJobs = parseListenerJobs(text, { runner: runner.label, source: sourceLabel });
    allListenerJobs.push(...parsedJobs);
    if (item.statOk) {
      const nextEntry = {
        kind: 'listener',
        size: item.entry.size,
        mtimeMs: item.entry.mtimeMs,
        jobs: parsedJobs,
      };
      nextFiles[item.entry.name] = nextEntry;
      if (
        !item.prev ||
        item.prev.size !== nextEntry.size ||
        item.prev.mtimeMs !== nextEntry.mtimeMs ||
        JSON.stringify(item.prev.jobs) !== JSON.stringify(nextEntry.jobs)
      ) {
        cacheDirty = true;
      }
    }
  }

  const workerDetails = [];
  for (const item of workerPlan) {
    if (item.cacheHit) {
      workerDetails.push({ fileName: item.entry.name, detail: item.prev.detail });
      nextFiles[item.entry.name] = item.prev;
      continue;
    }
    const text = allTextsMap.get(item.fullPath);
    if (!text) continue;
    const detail = parseWorkerLog(text, item.entry.name);
    workerDetails.push({ fileName: item.entry.name, detail });
    if (item.statOk) {
      const nextEntry = {
        kind: 'worker',
        size: item.entry.size,
        mtimeMs: item.entry.mtimeMs,
        detail,
      };
      nextFiles[item.entry.name] = nextEntry;
      if (
        !item.prev ||
        item.prev.size !== nextEntry.size ||
        item.prev.mtimeMs !== nextEntry.mtimeMs ||
        JSON.stringify(item.prev.detail) !== JSON.stringify(nextEntry.detail)
      ) {
        cacheDirty = true;
      }
    }
  }

  if (prevFiles) {
    const prevKeys = Object.keys(prevFiles);
    const nextKeys = Object.keys(nextFiles);
    if (prevKeys.length !== nextKeys.length) cacheDirty = true;
  } else if (Object.keys(nextFiles).length > 0) {
    cacheDirty = true;
  }

  const jobs = attachWorkers(allListenerJobs, workerDetails, {
    runner: runner.label,
    source: sourceLabel,
  });

  // 运行中任务详情：如果有正在执行的 worker，从最新 worker log 中提取正在执行的 step 和进度
  let currentJob = null;
  if (workerProcs.length > 0) {
    const baseCurrent = currentJobFromListener(newestListenerText);
    const newestWorker = workerDetails[workerDetails.length - 1]?.detail;
    if (newestWorker) {
      const activeStep = newestWorker.steps.find((s) => s.result == null);
      currentJob = {
        name: newestWorker.name ?? baseCurrent?.name ?? 'Running job',
        started: newestWorker.started ?? baseCurrent?.started ?? null,
        id: newestWorker.id ?? null,
        current_step: activeStep?.name ?? null,
        step_index: activeStep ? newestWorker.steps.indexOf(activeStep) + 1 : newestWorker.steps.length,
        step_total: newestWorker.step_count || newestWorker.steps.length || 0,
        steps: newestWorker.steps.slice(-5), // 紧凑模式只附带最新几个步骤
      };
    } else {
      currentJob = baseCurrent;
    }
  }

  const unitActive = show.ActiveState === 'active';
  let state = 'unknown';
  if (listenerProcs.length > 0 || unitActive) state = workerProcs.length > 0 ? 'busy' : 'idle';
  else if (show.ActiveState) state = show.ActiveState;

  const cpuNsec = parseCounter(show.CPUUsageNSec);
  return {
    runner: {
      id: runner.id,
      label: runner.label,
      transport: spec,
      source: describeTransport(spec),
      install_dir: installDir,
      work_dir: workDir,
      diag_dir: diagDir,
      identity,
      unit: unit ?? null,
      unit_state: show.ActiveState ?? null,
      unit_substate: show.SubState ?? null,
      unit_enabled: show.UnitFileState ?? null,
      main_pid: parseCounter(show.MainPID),
      n_restarts: parseCounter(show.NRestarts),
      result: show.Result ?? null,
      active_since: show.ActiveEnterTimestamp ?? null,
      memory_current_bytes: parseCounter(show.MemoryCurrent),
      memory_peak_bytes: parseCounter(show.MemoryPeak),
      cpu_usage_sec: cpuNsec ? Math.round((cpuNsec / 1e9) * 1000) / 1000 : 0,
      process_rss_bytes: processRss,
      work_bytes: workBytes,
      processes: mine,
      listener_running: listenerProcs.length > 0,
      worker_running: workerProcs.length > 0,
      state,
      current_job: currentJob,
      error: null,
    },
    jobs,
    cacheUpdate: { files: nextFiles, dirty: cacheDirty },
  };
}

/**
 * Collect every enabled runner in the registry.
 *
 * A runner that fails (host offline, WSL stopped) yields an `error` snapshot
 * instead of aborting the pass, so one broken entry cannot hide the others.
 */
export async function collectRunners(
  registry,
  {
    limits = DEFAULT_LIMITS,
    now = new Date(),
    skipWorkSize = false,
    dirSizeTimeoutMs = 5000,
    dataDir = null,
    pool = createTransportPool(),
  } = {},
) {
  const cache = await loadCollectCache(dataDir);
  const hostProcesses = new Map();
  const getHostProcesses = (transport, spec) => {
    const key = describeTransport({ ...normalizeTransportSpec(spec), path: '' });
    if (!hostProcesses.has(key)) {
      hostProcesses.set(key, listProcesses(transport));
    }
    return hostProcesses.get(key);
  };

  const snapshots = [];
  const allJobs = [];
  let cacheDirty = false;
  const enabledRunners = (registry.runners ?? []).filter((r) => r.enabled !== false);
  const runnerResults = await Promise.all(
    enabledRunners.map(async (runner) => {
      let transport;
      let spec;
      try {
        spec = normalizeTransportSpec(runner.transport);
        transport = pool.get(spec);
      } catch (error) {
        return { snapshot: { ...runner, state: 'error', error: String(error?.message ?? error) }, jobs: [] };
      }
      const cacheKey = runner.id || describeTransport(spec);
      try {
        const { runner: snapshot, jobs, cacheUpdate } = await collectOne(transport, runner, {
          limits,
          now,
          skipWorkSize,
          dirSizeTimeoutMs,
          getProcesses: () => getHostProcesses(transport, spec),
          runnerCache: cache ? cache.runners[cacheKey] ?? null : null,
        });
        return { snapshot, jobs, cacheKey, cacheUpdate };
      } catch (error) {
        return {
          snapshot: {
            id: runner.id,
            label: runner.label,
            transport: spec,
            source: describeTransport(spec),
            install_dir: runner.transport?.path ?? '',
            state: 'error',
            error: String(error?.message ?? error),
          },
          jobs: [],
        };
      }
    }),
  );

  for (const res of runnerResults) {
    snapshots.push({ runner: res.snapshot, jobs: res.jobs });
    allJobs.push(...res.jobs);
    if (cache && res.cacheKey && res.cacheUpdate) {
      cache.runners[res.cacheKey] = { files: res.cacheUpdate.files };
      if (res.cacheUpdate.dirty) cacheDirty = true;
    }
  }

  if (cache && cacheDirty) {
    await saveCollectCache(dataDir, cache).catch(() => {});
  }

  return { snapshots, jobs: allJobs };
}

/** Host facts for the snapshot header (best-effort, never throws). */
export async function hostFacts(transport) {
  const script = [
    'echo "cpus=$(nproc 2>/dev/null || echo 0)"',
    'echo "host=$(hostname)"',
    'echo "load=$(cut -d" " -f1-3 /proc/loadavg 2>/dev/null)"',
    'awk \'/MemTotal|MemAvailable/ {printf "%s=%s\\n", $1, $2}\' /proc/meminfo 2>/dev/null',
    'df -B1 / 2>/dev/null | tail -1 | awk \'{printf "disk_size=%s disk_used=%s disk_avail=%s\\n", $2, $3, $4}\'',
  ].join('\n');
  const r = await transport.runScript(script);
  const fields = {};
  for (const line of r.stdout.split('\n')) {
    const idx = line.indexOf('=');
    if (idx > 0) fields[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
  }
  const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  return {
    hostname: fields.host || null,
    cpus: num(fields.cpus),
    loadavg: (fields.load || '').split(/\s+/).filter(Boolean).map(Number),
    memory: {
      total_kb: num(fields.MemTotal),
      available_kb: num(fields.MemAvailable),
    },
    disk_root: {
      size_bytes: num(fields.disk_size),
      used_bytes: num(fields.disk_used),
      avail_bytes: num(fields.disk_avail),
    },
  };
}

/** Probe a transport for a runner install at `dir` (used by `add --probe`). */
export async function probeInstall(transport, dir) {
  const identity = await readRunnerConfig(transport, dir);
  return identity ? { ok: true, identity, dir } : { ok: false, dir, reason: 'no readable .runner file' };
}

/** Convenience: discover candidates on a bare spec without a registry. */
export async function discoverSpec(spec, extraPaths = []) {
  const pool = createTransportPool();
  const transport = pool.get(spec);
  return discoverOnTransport(transport, { extraPaths });
}
