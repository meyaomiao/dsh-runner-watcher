/**
 * Near-real-time runner status: one batched round trip per transport.
 *
 * Full collection parses every _diag log file (minutes over WSL). Live status
 * only answers "is each runner up, how much memory, what is it running now",
 * and everything one host has to say fits into a single shell script — the
 * round trips cost, not the work. The script emits one `\u001f`-separated
 * record per install directory; parsing happens in Node.
 * @module dsh-runner-watcher/core/livestatus
 */

import { normalizeTransportSpec, describeTransport, shq } from './transport.js';
import { normalizeDirKey } from './util.js';

export const LIVE_STATUS_CONCURRENCY = 6;

async function mapBounded(items, limit, worker) {
  if (!items.length) return [];
  const cap = Math.max(1, Math.min(limit, items.length));
  const results = new Array(items.length);
  let nextIdx = 0;

  async function runOne() {
    while (nextIdx < items.length) {
      const idx = nextIdx;
      nextIdx += 1;
      results[idx] = await worker(items[idx], idx);
    }
  }

  await Promise.all(Array.from({ length: cap }, () => runOne()));
  return results;
}

/**
 * Exponential backoff tracker for failing/unreachable live-status transports.
 * Doubles delay per consecutive failure up to `maxMs` and resets immediately
 * once a probe succeeds.
 */
export function createLiveBackoffTracker({ baseMs = 15_000, maxMs = 300_000 } = {}) {
  const base = Math.max(1, Number(baseMs) || 15_000);
  const max = Math.max(base, Number(maxMs) || 300_000);
  const state = new Map();

  return {
    shouldSkip(key, nowMs = Date.now()) {
      const entry = state.get(key);
      return Boolean(entry && Number(nowMs) < entry.nextAllowedAt);
    },
    recordFailure(key, nowMs = Date.now(), error = null) {
      const ts = Number(nowMs);
      const prev = state.get(key);
      const failures = (prev?.failures ?? 0) + 1;
      const delayMs = Math.min(max, base * 2 ** Math.min(30, failures - 1));
      const entry = {
        failures,
        delayMs,
        nextAllowedAt: ts + delayMs,
        lastFailedAt: ts,
        lastError: error != null ? String(error) : null,
      };
      state.set(key, entry);
      return { ...entry };
    },
    recordSuccess(key) {
      state.delete(key);
    },
    getState(key) {
      const entry = state.get(key);
      return entry ? { ...entry } : null;
    },
    snapshot() {
      return Object.fromEntries([...state.entries()].map(([k, v]) => [k, { ...v }]));
    },
    reset(key) {
      if (key === undefined) state.clear();
      else state.delete(key);
    },
  };
}

/**
 * Build one POSIX script that reports every install directory on the host.
 * @param {string[]} dirs - runner install directories (the `.runner` level)
 */
export function buildLiveStatusScript(dirs) {
  const list = (dirs ?? []).map((d) => shq(d)).join(' ');
  return [
    'set +e',
    'ps_out=$(ps -eo args 2>/dev/null)',
    `for d in ${list}; do`,
    `  u=$(grep -l "^WorkingDirectory=$d$" /etc/systemd/system/actions.runner.*.service 2>/dev/null | head -1)`,
    '  u=${u##*/}',
    `  st=''`,
    `  if [ -n "$u" ]; then st=$(systemctl show --no-pager -p ActiveState -p SubState -p NRestarts -p MemoryCurrent -p MemoryPeak -p CPUUsageNSec -- "$u" 2>/dev/null | tr '\\n' '|'); fi`,
    '  lst=0; wrk=0',
    `  printf '%s\\n' "$ps_out" | grep -F -- "$d/bin/Runner.Listener" | grep -v grep >/dev/null && lst=1`,
    `  printf '%s\\n' "$ps_out" | grep -F -- "$d/bin/Runner.Worker" | grep -v grep >/dev/null && wrk=1`,
    `  job=''`,
    `  f=$(ls -1t "$d"/_diag/Worker_*.log 2>/dev/null | head -1)`,
    `  if [ -n "$f" ]; then job=$(grep -ao 'jobDisplayName": *"[^"]*"' "$f" 2>/dev/null | head -1 | sed 's/.*: *"//;s/"$//'); fi`,
    `  printf 'RW1\\037%s\\037%s\\037%s\\037%s\\037%s\\037%s\\n' "$d" "$u" "$st" "$lst" "$wrk" "$job"`,
    'done',
  ].join('\n');
}

const UNIT_FIELDS = {
  ActiveState: 'active',
  SubState: 'sub',
  NRestarts: 'restarts',
  MemoryCurrent: 'memCurrent',
  MemoryPeak: 'memPeak',
  CPUUsageNSec: 'cpuNSec',
};
const UNIT_TEXT = new Set(['active', 'sub']);

/**
 * Parse the batched script output into rows.
 * @returns {Array<{path,unit,active,sub,restarts,memCurrent,memPeak,cpuSec,listener,worker,job}>}
 */
export function parseLiveStatusOutput(text) {
  const rows = [];
  for (const line of String(text ?? '').split('\n')) {
    if (!line.startsWith('RW1\u001f')) continue;
    const parts = line.slice(4).split('\u001f');
    if (parts.length < 6) continue;
    const [dir, unit, st, lst, wrk, job] = parts;
    const unitProps = {};
    String(st ?? '')
      .split('|')
      .filter(Boolean)
      .forEach((kv) => {
        const eq = kv.indexOf('=');
        if (eq < 0) return;
        const field = UNIT_FIELDS[kv.slice(0, eq)];
        if (!field) return;
        const value = kv.slice(eq + 1);
        if (UNIT_TEXT.has(field)) unitProps[field] = value;
        else {
          const n = Number(value);
          unitProps[field] = Number.isFinite(n) ? n : null;
        }
      });
    rows.push({
      path: dir || null,
      unit: unit ? unit : null,
      active: unitProps.active ?? null,
      sub: unitProps.sub ?? null,
      restarts: unitProps.restarts ?? null,
      memCurrent: unitProps.memCurrent ?? null,
      memPeak: unitProps.memPeak ?? null,
      cpuSec: unitProps.cpuNSec != null ? unitProps.cpuNSec / 1e9 : null,
      listener: lst === '1',
      worker: wrk === '1',
      job: job || null,
    });
  }
  return rows;
}

/**
 * State word for the dashboard pill, derived from live evidence alone.
 *
 * systemd is the best evidence but not the only kind: a macOS/launchd host
 * reports no unit at all and is still perfectly observable through its
 * processes. A running Runner.Worker is decisive on its own, and a listener
 * without a worker means "idle".
 */
export function liveStateOf(row) {
  if (!row) return 'unknown';
  if (row.active === 'inactive' || row.active === 'failed') return 'offline';
  if (row.worker) return 'busy';
  if (row.active === 'active' || row.listener) return 'idle';
  return 'unknown';
}

/**
 * One round trip per transport for every registered runner, executed in
 * parallel with bounded concurrency (capped at 6).
 * @returns `{ ts, runners, errors, skipped }` — runners not answering keep
 * nothing here; the caller merges over its cache, so a failed host simply
 * leaves stale rows.
 */
export async function collectLiveStatus(
  session,
  { now = new Date(), backoff = null, concurrency = LIVE_STATUS_CONCURRENCY } = {},
) {
  const nowDate = now instanceof Date ? now : new Date(now);
  const nowMs = nowDate.getTime();
  const runners = (session.listRunners() ?? []).filter((r) => r.enabled !== false && r.transport && r.transport.path);
  const groups = new Map();
  for (const r of runners) {
    const spec = normalizeTransportSpec(r.transport);
    const key = describeTransport({ ...spec, path: '' });
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ runner: r, spec });
  }

  const cap = Math.max(1, Math.min(LIVE_STATUS_CONCURRENCY, Number(concurrency) || LIVE_STATUS_CONCURRENCY));
  const groupResults = await mapBounded([...groups.entries()], cap, async ([key, group]) => {
    if (backoff?.shouldSkip?.(key, nowMs)) {
      const st = backoff.getState?.(key);
      return {
        rows: [],
        error: null,
        skipped: {
          transport: key,
          failures: st?.failures ?? 1,
          nextAllowedAt: st?.nextAllowedAt ? new Date(st.nextAllowedAt).toISOString() : null,
        },
      };
    }

    const dirs = group.map((g) => g.spec.path).filter(Boolean);
    if (!dirs.length) return { rows: [], error: null, skipped: null };

    const transport = session.pool.get(group[0].spec);
    try {
      const script = buildLiveStatusScript(dirs);
      const r = await transport.runScript(script);
      const parsed = parseLiveStatusOutput(r?.stdout);
      const transportFailed = Boolean(
        r?.failed || r?.timedOut || r?.spawnError || (r?.code != null && r.code !== 0),
      );
      if (transportFailed && parsed.length === 0) {
        const message =
          r?.spawnError ||
          (r?.timedOut ? 'live status probe timed out' : String(r?.stderr ?? '').trim() || `exit code ${r?.code}`);
        backoff?.recordFailure?.(key, nowMs, message);
        return {
          rows: [],
          error: { transport: describeTransport(group[0].spec), message },
          skipped: null,
        };
      }
      backoff?.recordSuccess?.(key);
      const rows = [];
      for (const row of parsed) {
        const hit = group.find((g) => normalizeDirKey(g.spec.path) === normalizeDirKey(row.path));
        if (!hit) continue;
        rows.push({
          id: hit.runner.id,
          label: hit.runner.label,
          ...row,
          state: liveStateOf(row),
        });
      }
      return { rows, error: null, skipped: null };
    } catch (error) {
      const message = String(error?.message ?? error);
      backoff?.recordFailure?.(key, nowMs, message);
      return {
        rows: [],
        error: { transport: describeTransport(group[0].spec), message },
        skipped: null,
      };
    }
  });

  const out = [];
  const errors = [];
  const skipped = [];
  for (const res of groupResults) {
    if (res.rows.length) out.push(...res.rows);
    if (res.error) errors.push(res.error);
    if (res.skipped) skipped.push(res.skipped);
  }
  return { ts: nowDate.toISOString(), runners: out, errors, skipped };
}

/**
 * Runners whose job just finished: present in both snapshots, busy before and
 * no longer busy. A runner that vanished (host stopped answering) or appeared
 * is not a completion signal — absence of evidence is not a finished job.
 * @returns the ids that went busy -> not-busy
 */
export function detectBusyToIdle(prevRunners, nextRunners) {
  const before = new Map((prevRunners ?? []).map((r) => [r.id, r]));
  const finished = [];
  for (const r of nextRunners ?? []) {
    const was = before.get(r.id);
    if (!was) continue;
    if (was.state === 'busy' && r.state !== 'busy') finished.push(r.id);
  }
  return finished;
}

/**
 * Decide whether a detection should turn into a collection: something must have
 * finished, no collection may be running, and the cooldown must have elapsed.
 */
export function shouldAutoCollect({ now, lastAt = null, cooldownMs = 0, running = false, completions = [] } = {}) {
  if (running) return false;
  if (!(completions ?? []).length) return false;
  if (lastAt != null && Number(now) - Number(lastAt) < Number(cooldownMs ?? 0)) return false;
  return true;
}
