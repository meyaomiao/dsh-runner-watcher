/**
 * Session orchestration.
 *
 * The plugin tools, the CLI and the tests all drive the same object: a session
 * bound to one data directory. Keeping the sequence here (discover -> collect
 * -> store -> analyze -> render) means the agent-facing tools and the
 * command-line path can never drift apart.
 * @module dsh-runner-watcher/core/session
 */

import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { analyze } from './analyze.js';
import { collectRunners, hostFacts } from './collect.js';
import { discoverOnTransport, readRunnerConfig } from './discover.js';
import {
  addRunner as addRunnerEntry,
  associateCandidates,
  dropPending,
  findRunner,
  loadRegistry,
  removeRunner as removeRunnerEntry,
  saveRegistry,
} from './registry.js';
import { writeDashboard } from './report.js';
import { appendJsonl, compactSnapshots, filterWindow, loadJobs, snapshotsPath, upsertJobs } from './store.js';
import { createTransport, createTransportPool, describeTransport, listWslDistros, normalizeTransportSpec } from './transport.js';
import { toIso } from './util.js';

export const SNAPSHOT_COMPACT_INTERVAL_MS = 60 * 60 * 1000;
export const SNAPSHOT_COMPACT_BYTES = 1024 * 1024;
const SNAPSHOT_COMPACT_RETRIGGER_GROWTH = 256 * 1024;
const snapshotCompactState = new Map(); // resolvedDataDir -> { lastCheckedAt, lastSize }

async function maybeCompactSnapshots(dataDir, { nowMs = Date.now(), maxRows = 2000, maxAgeDays = 30 } = {}) {
  const key = path.resolve(dataDir);
  const file = snapshotsPath(dataDir);
  let size = 0;
  try {
    size = (await fs.stat(file)).size;
  } catch {
    return null;
  }
  const prev = snapshotCompactState.get(key);
  const dueByTime = !prev || nowMs - prev.lastCheckedAt >= SNAPSHOT_COMPACT_INTERVAL_MS;
  const dueBySize =
    size > SNAPSHOT_COMPACT_BYTES &&
    (!prev || prev.lastSize <= SNAPSHOT_COMPACT_BYTES || size >= prev.lastSize + SNAPSHOT_COMPACT_RETRIGGER_GROWTH);
  if (!dueByTime && !dueBySize) return null;

  const result = await compactSnapshots(dataDir, { maxRows, maxAgeDays, now: nowMs }).catch(() => null);
  let afterSize = size;
  try {
    afterSize = (await fs.stat(file)).size;
  } catch {
    afterSize = 0;
  }
  snapshotCompactState.set(key, { lastCheckedAt: nowMs, lastSize: afterSize });
  return result;
}

export function resetSnapshotCompactThrottle(dataDir) {
  if (dataDir === undefined) snapshotCompactState.clear();
  else snapshotCompactState.delete(path.resolve(dataDir));
}

async function writeJsonAtomic(file, value) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}.tmp`;
  await fs.writeFile(tmp, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
  await fs.rename(tmp, file);
}

export const DEFAULT_SETTINGS = {
  windowHours: 168,
  rollingWindow: 6,
  autoDiscover: true,
  autoAdopt: false,
  refreshSeconds: 0,
  liveIntervalSec: 0,
  autoCollectOnIdle: false,
  autoCollectCooldownSec: 600,
  skipWorkSize: false,
  dirSizeTimeoutMs: 5000,
  githubLive: true,
};

/** Parse a `kind:target` shorthand or a JSON object into a transport spec. */
export function parseTransportSpec(input) {
  if (!input) return null;
  if (typeof input === 'object') return normalizeTransportSpec(input);
  const text = String(input).trim();
  if (!text) return null;
  if (text.startsWith('{')) {
    try {
      return normalizeTransportSpec(JSON.parse(text));
    } catch {
      throw new TypeError(`invalid transport JSON: ${text}`);
    }
  }
  const [kind, ...rest] = text.split(':');
  const target = rest.join(':');
  const lower = kind.toLowerCase();
  if (lower === 'local') return normalizeTransportSpec({ kind: 'local', path: target || undefined });
  if (lower === 'wsl') {
    const [distro, ...tail] = target.split(':');
    return normalizeTransportSpec({ kind: 'wsl', distro, path: tail.join(':') });
  }
  if (lower === 'ssh') {
    const [hostPart, ...tail] = target.split(':');
    const at = hostPart.indexOf('@');
    return normalizeTransportSpec({
      kind: 'ssh',
      host: at >= 0 ? hostPart.slice(at + 1) : hostPart,
      user: at >= 0 ? hostPart.slice(0, at) : undefined,
      path: tail.join(':'),
    });
  }
  // Bare path -> a local transport.
  return normalizeTransportSpec({ kind: 'local', path: text });
}

/**
 * The transports a discovery pass should sweep when the caller named none:
 * this machine, every WSL distribution, anything already in the registry,
 * and optional SSH hosts exported by Server Deck (`<DSH_HOME>/server-deck.json`).
 */
export async function defaultTransports(registry, { dshHome } = {}) {
  const specs = [{ kind: 'local' }];
  for (const distro of await listWslDistros()) specs.push({ kind: 'wsl', distro });
  for (const runner of registry.runners ?? []) {
    if (runner.transport) specs.push(runner.transport);
  }

  // Optional Server Deck host integration: discover runners on key-authenticated
  // SSH hosts listed in `<DSH_HOME>/server-deck.json`. Only adds a WSL route when
  // explicitly tagged with `wsl` or carrying `wslDistro`.
  if (process.env.DSH_RUNNER_WATCHER_DISABLE_SERVER_DECK !== '1') {
    try {
      const home = dshHome || process.env.DSH_HOME || path.join(os.homedir(), '.dsh');
      const deckFile = path.join(home, 'server-deck.json');
      const deck = JSON.parse(await fs.readFile(deckFile, 'utf8'));
      for (const h of deck?.hosts ?? []) {
        if (h?.auth !== 'key') continue;
        const host = h.host || h.name;
        if (!host) continue;
        const spec = {
          kind: 'ssh',
          host: String(host),
          user: h.username ? String(h.username) : undefined,
          port: h.port ? Number(h.port) : undefined,
          identityFile: h.keyPath ? String(h.keyPath) : undefined,
        };
        specs.push(spec);
        const wslDistro =
          typeof h.wslDistro === 'string' && h.wslDistro.trim()
            ? h.wslDistro.trim()
            : Array.isArray(h.tags) && h.tags.includes('wsl')
              ? 'Ubuntu'
              : null;
        if (wslDistro) {
          specs.push({ ...spec, wslDistro });
        }
      }
    } catch {
      /* Server Deck not installed or unreadable: silently skip */
    }
  }

  const seen = new Set();
  return specs
    .map(normalizeTransportSpec)
    .filter((spec) => {
      // Compare without the path so one entry per host is enough for scanning.
      const key = describeTransport({ ...spec, path: '' });
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

/** Pick the transport whose host facts best describe where the runners live. */
function primaryHostTransport(transports) {
  return transports.find((t) => t.kind === 'wsl') ?? transports[0] ?? createTransport({ kind: 'local' });
}

export async function openSession({ dataDir, settings = {} } = {}) {
  if (!dataDir) throw new TypeError('openSession requires a dataDir');
  await fs.mkdir(dataDir, { recursive: true });
  // An explicitly-undefined key must not shadow a default: a CLI that passes
  // `{ windowHours: undefined }` means "use the default", not "no window".
  const merged = { ...DEFAULT_SETTINGS };
  for (const [key, value] of Object.entries(settings)) {
    if (value !== undefined) merged[key] = value;
  }
  const session = {
    dataDir,
    settings: merged,
    registry: await loadRegistry(dataDir),
    pool: createTransportPool(),
  };

  session.reload = async () => {
    session.registry = await loadRegistry(dataDir);
    return session.registry;
  };
  session.save = async () => saveRegistry(dataDir, session.registry);

  session.listRunners = () => session.registry.runners ?? [];

  session.addRunner = async (spec) => {
    const transport = normalizeTransportSpec(
      spec.transport ?? parseTransportSpec(spec.path ?? spec.transportSpec),
    );
    // Read `.runner` before registering so the entry is keyed by the GitHub
    // agent from the start, and so the label defaults to the agent name.
    let identity = spec.identity ?? null;
    if (!identity) {
      try {
        identity = await readRunnerConfig(session.pool.get(transport), transport.path);
      } catch {
        // A runner that cannot be read right now is still worth registering;
        // it lands path-keyed and is re-keyed by the next discovery pass.
        identity = null;
      }
    }
    const { runner, created } = addRunnerEntry(session.registry, {
      label: spec.label,
      transport,
      identity,
      tags: spec.tags,
      addedBy: spec.addedBy ?? 'manual',
    });
    await session.save();
    return { runner, created, probed: identity != null };
  };

  session.removeRunner = async (selector) => {
    const removed = removeRunnerEntry(session.registry, selector);
    if (removed) await session.save();
    return removed;
  };

  session.discover = async ({ transports, adopt = null, extraPaths = [] } = {}) => {
    const specs = (transports?.length ? transports : await defaultTransports(session.registry))
      .map(parseTransportSpec)
      .filter(Boolean);
    const candidates = [];
    const errors = [];
    const unreachable = [];
    for (const spec of specs) {
      try {
        const transport = session.pool.get(spec);
        candidates.push(...(await discoverOnTransport(transport, { extraPaths })));
      } catch (error) {
        const where = describeTransport(spec);
        errors.push({ transport: where, message: String(error?.message ?? error) });
        unreachable.push(describeTransport({ ...normalizeTransportSpec(spec), path: '' }));
      }
    }
    const shouldAdopt = adopt ?? session.settings.autoAdopt === true;
    const association = associateCandidates(session.registry, candidates, {
      autoAdopt: shouldAdopt,
      unreachable,
    });
    await session.save();
    return { candidates, errors, association, adopted: shouldAdopt };
  };

  session.adoptPending = async (selectors = []) => {
    const pending = session.registry.pending ?? [];
    const chosen = selectors.length
      ? pending.filter((p) =>
          selectors.some(
            (sel) =>
              p.id === sel ||
              String(p.label ?? '').toLowerCase() === String(sel).toLowerCase() ||
              String(p.path ?? '') === String(sel),
          ),
        )
      : pending;
    const adopted = [];
    for (const entry of chosen) {
      const { runner } = addRunnerEntry(session.registry, {
        label: entry.label,
        transport: entry.transport,
        identity: entry.identity,
        addedBy: 'adopted',
      });
      runner.state = 'present';
      runner.lastSeenAt = new Date().toISOString();
      adopted.push(runner);
      dropPending(session.registry, entry.id);
    }
    await session.save();
    return adopted;
  };

  session.liveStatus = async ({ transports } = {}) => {
    const specs = (transports?.length ? transports : await defaultTransports(session.registry))
      .map(parseTransportSpec)
      .filter(Boolean);
    const hostTransport = primaryHostTransport(specs.map((spec) => session.pool.get(spec)));
    let host = null;
    try {
      host = await hostFacts(hostTransport);
    } catch {
      host = null;
    }
    const { snapshots } = await collectRunners(session.registry, {
      now: new Date(),
      skipWorkSize: session.settings.skipWorkSize === true,
      dirSizeTimeoutMs: session.settings.dirSizeTimeoutMs,
      dataDir,
      pool: session.pool,
    });
    return {
      ts: toIso(new Date()),
      host,
      runners: snapshots.map((s) => s.runner),
      registry: { runners: session.listRunners(), pending: session.registry.pending ?? [] },
    };
  };

  session.collect = async ({ hours, autoDiscover = null, transports, writeDashboardFile = false } = {}) => {
    const windowHours = hours ?? session.settings.windowHours;
    const discovery = autoDiscover ?? session.settings.autoDiscover
      ? await session.discover({ transports }).catch(() => null)
      : null;
    const { snapshots, jobs } = await collectRunners(session.registry, {
      now: new Date(),
      skipWorkSize: session.settings.skipWorkSize === true,
      dirSizeTimeoutMs: session.settings.dirSizeTimeoutMs,
      dataDir,
      pool: session.pool,
    });
    const stored = await upsertJobs(dataDir, jobs);

    const specs = await defaultTransports(session.registry);
    let host = null;
    try {
      host = await hostFacts(primaryHostTransport(specs.map((spec) => session.pool.get(spec))));
    } catch {
      host = null;
    }
    const snapshot = {
      ts: toIso(new Date()),
      host,
      runners: snapshots.map((s) => s.runner),
      jobCount: stored.length,
      collected: jobs.length,
    };
    await appendJsonl(snapshotsPath(dataDir), snapshot);
    await maybeCompactSnapshots(dataDir);
    await writeJsonAtomic(path.join(dataDir, 'last_state.json'), snapshot);

    const stats = analyze(filterWindow(stored, windowHours), {
      windowHours,
      rollingWindow: session.settings.rollingWindow,
    });
    const result = { snapshot, stats, jobs: filterWindow(stored, windowHours), stored, discovery };
    if (writeDashboardFile) {
      result.dashboard = await writeDashboard({
        snapshot,
        stats,
        jobs: result.jobs,
        registry: session.registry,
        hours: windowHours,
        rollingWindow: session.settings.rollingWindow,
        refreshSeconds: session.settings.refreshSeconds ?? 0,
        liveIntervalSec: session.settings.liveIntervalSec ?? 0,
        dataDir,
      });
    }
    return result;
  };

  session.analyze = async ({ hours } = {}) => {
    const windowHours = hours ?? session.settings.windowHours;
    const jobs = filterWindow(await loadJobs(dataDir), windowHours);
    return analyze(jobs, { windowHours, rollingWindow: session.settings.rollingWindow });
  };

  session.jobs = async ({ hours } = {}) => {
    const windowHours = hours ?? session.settings.windowHours;
    return filterWindow(await loadJobs(dataDir), windowHours);
  };

  session.dashboard = async ({ hours, outFile, refreshSeconds, liveIntervalSec } = {}) => {
    const windowHours = hours ?? session.settings.windowHours;
    const jobs = filterWindow(await loadJobs(dataDir), windowHours);
    const stats = analyze(jobs, { windowHours, rollingWindow: session.settings.rollingWindow });
    const lastState = path.join(dataDir, 'last_state.json');
    let snapshot;
    try {
      snapshot = JSON.parse(await fs.readFile(lastState, 'utf8'));
    } catch {
      snapshot = { ts: toIso(new Date()), host: null, runners: [], jobCount: jobs.length };
    }
    return writeDashboard(
      {
        snapshot,
        stats,
        jobs,
        registry: session.registry,
        hours: windowHours,
        rollingWindow: session.settings.rollingWindow,
        refreshSeconds: refreshSeconds ?? session.settings.refreshSeconds ?? 0,
        liveIntervalSec: liveIntervalSec ?? session.settings.liveIntervalSec ?? 0,
        dataDir,
      },
      { outFile },
    );
  };

  session.findRunner = (selector) => findRunner(session.registry, selector);

  return session;
}
