/**
 * Compact chart-ready aggregates for the sidebar panel.
 *
 * The raw job store is ~1 MB for a week; the panel only needs a few KB of
 * pre-bucketed numbers. Buckets use the host's local time zone so "today"
 * and the weekday/hour heatmap match what the user sees on the clock.
 * @module dsh-runner-watcher/core/insights
 */

const DAY_MS = 86_400_000;
const MAX_DAYS = 60;
const RECENT_PER_RUNNER = 24;

function kindOf(result) {
  const r = String(result ?? '').toLowerCase();
  if (r === 'succeeded' || r === 'success') return 'ok';
  if (r === 'failed' || r === 'failure') return 'fail';
  if (r.startsWith('cancel')) return 'cancel';
  return 'other';
}

function pct(sorted, p) {
  if (!sorted.length) return null;
  const i = Math.min(sorted.length - 1, Math.max(0, Math.round((sorted.length - 1) * p)));
  return sorted[i];
}

function dayKey(ms) {
  const d = new Date(ms);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${dd}`;
}

function startOfLocalDay(ms) {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function tsOf(job) {
  const t = Date.parse(job.started ?? job.finished ?? '');
  return Number.isFinite(t) ? t : null;
}

function aggregateSteps(jobs, limit) {
  const map = new Map();
  for (const job of jobs) {
    for (const s of job.steps ?? []) {
      if (!s?.name) continue;
      const d = Number(s.duration_sec) || 0;
      const row = map.get(s.name) ?? { name: s.name, count: 0, total: 0, max: 0, failed: 0 };
      row.count += 1;
      row.total += d;
      row.max = Math.max(row.max, d);
      if (kindOf(s.result) === 'fail') row.failed += 1;
      map.set(s.name, row);
    }
  }
  return [...map.values()]
    .map((r) => ({ ...r, avg: r.count ? Math.round(r.total / r.count) : 0 }))
    .filter((r) => r.total > 0 || r.failed > 0)
    .sort((a, b) => b.total - a.total)
    .slice(0, limit);
}

/**
 * @param jobs - scored job rows (already filtered to the window)
 * @param options.hours - window size; >= 99999 or <= 0 means "everything"
 */
export function buildInsights(jobs, { hours, now = Date.now() } = {}) {
  const rows = (jobs ?? [])
    .map((j) => ({ j, t: tsOf(j) }))
    .filter((x) => x.t != null)
    .sort((a, b) => a.t - b.t);

  const unbounded = !hours || hours <= 0 || hours >= 99999;
  const firstTs = rows[0]?.t ?? now;
  const windowStart = unbounded ? firstTs : now - hours * 3_600_000;
  const windowSec = Math.max(1, (now - windowStart) / 1000);

  // Daily buckets, oldest -> newest, capped so "all" stays readable.
  const lastDay = startOfLocalDay(now);
  let firstDay = startOfLocalDay(Math.max(windowStart, firstTs));
  if ((lastDay - firstDay) / DAY_MS + 1 > MAX_DAYS) firstDay = lastDay - (MAX_DAYS - 1) * DAY_MS;
  const days = [];
  const dayIndex = new Map();
  for (let d = firstDay; d <= lastDay; d += DAY_MS) {
    // DST-safe: re-snap to local midnight each step.
    const snapped = startOfLocalDay(d + 3_600_000 * 2);
    const key = dayKey(snapped);
    if (dayIndex.has(key)) continue;
    dayIndex.set(key, days.length);
    days.push({ day: key, ok: 0, fail: 0, other: 0, busy: 0, _d: [] });
  }

  const heat = Array.from({ length: 7 }, () => new Array(24).fill(0));
  const perRunner = new Map();
  const byName = new Map();
  const durations = [];
  let ok = 0;
  let fail = 0;
  let busy = 0;

  for (const { j, t } of rows) {
    const k = kindOf(j.result);
    const dur = Number(j.duration_sec) || 0;
    if (k === 'ok') ok += 1;
    else if (k === 'fail') fail += 1;
    busy += dur;
    if (dur > 0) durations.push(dur);

    const di = dayIndex.get(dayKey(t));
    if (di != null) {
      const b = days[di];
      if (k === 'ok') b.ok += 1;
      else if (k === 'fail') b.fail += 1;
      else b.other += 1;
      b.busy += dur;
      if (dur > 0) b._d.push(dur);
    }
    const dt = new Date(t);
    heat[(dt.getDay() + 6) % 7][dt.getHours()] += 1;

    const n = byName.get(j.name) ?? { name: j.name, count: 0, failed: 0, last_failed: null, total: 0 };
    n.count += 1;
    n.total += dur;
    if (k === 'fail') {
      n.failed += 1;
      n.last_failed = j.started ?? n.last_failed;
    }
    byName.set(j.name, n);

    const label = j.runner ?? '-';
    const r = perRunner.get(label) ?? { jobs: [], ok: 0, fail: 0, busy: 0, daily: new Array(days.length).fill(0) };
    r.jobs.push(j);
    if (k === 'ok') r.ok += 1;
    else if (k === 'fail') r.fail += 1;
    r.busy += dur;
    if (di != null) r.daily[di] += 1;
    perRunner.set(label, r);
  }

  for (const b of days) {
    b._d.sort((x, y) => x - y);
    b.p50 = pct(b._d, 0.5);
    delete b._d;
    b.busy = Math.round(b.busy);
  }
  durations.sort((a, b) => a - b);

  const runners = {};
  for (const [label, r] of perRunner) {
    const ds = r.jobs.map((j) => Number(j.duration_sec) || 0).filter((d) => d > 0).sort((a, b) => a - b);
    let streak = 0;
    for (let i = r.jobs.length - 1; i >= 0; i -= 1) {
      if (kindOf(r.jobs[i].result) !== 'ok') break;
      streak += 1;
    }
    const lastFail = [...r.jobs].reverse().find((j) => kindOf(j.result) === 'fail');
    const failedStep = lastFail?.steps?.find((s) => kindOf(s.result) === 'fail')?.name ?? null;
    runners[label] = {
      count: r.jobs.length,
      ok: r.ok,
      fail: r.fail,
      busy_sec: Math.round(r.busy),
      util: Math.min(1, r.busy / windowSec),
      p50: pct(ds, 0.5),
      p95: pct(ds, 0.95),
      max: ds.at(-1) ?? null,
      streak,
      daily: r.daily,
      recent: r.jobs.slice(-RECENT_PER_RUNNER).map((j) => ({
        k: kindOf(j.result),
        d: Number(j.duration_sec) || 0,
        n: j.name,
        t: j.started,
        s: j.job_score ?? null,
      })),
      last_failure: lastFail
        ? { name: lastFail.name, started: lastFail.started, step: failedStep }
        : null,
      steps: aggregateSteps(r.jobs, 6),
    };
  }

  return {
    hours: unbounded ? 0 : hours,
    window_start: new Date(windowStart).toISOString(),
    generated_at: new Date(now).toISOString(),
    totals: {
      count: rows.length,
      ok,
      fail,
      busy_sec: Math.round(busy),
      p50: pct(durations, 0.5),
      p95: pct(durations, 0.95),
      runners_active: perRunner.size,
    },
    days,
    heat,
    failing: [...byName.values()]
      .filter((x) => x.failed > 0)
      .sort((a, b) => b.failed - a.failed || b.count - a.count)
      .slice(0, 6)
      .map(({ total, ...rest }) => rest),
    heavy: [...byName.values()]
      .sort((a, b) => b.total - a.total)
      .slice(0, 6)
      .map((x) => ({ name: x.name, count: x.count, total: Math.round(x.total), avg: Math.round(x.total / x.count) })),
    steps: aggregateSteps(rows.map((x) => x.j), 8),
    runners,
  };
}
